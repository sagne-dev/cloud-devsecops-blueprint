// Deploys an image that is already in the registry: runs migrations, then updates the API.
// Usage: node scripts/deploy-ecs.mjs <cluster> <image>
// Needs the AWS CLI and credentials. Used by .github/workflows/deploy-staging.yml.
import { execFile } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const serviceName = 'api';
const pollMs = 10_000;
const migrationTimeoutMs = 10 * 60_000;
const rolloutTimeoutMs = 15 * 60_000;

// Returned by AWS when reading a task definition, but not accepted when registering one.
const readOnlyFields = [
  'compatibilities',
  'deregisteredAt',
  'registeredAt',
  'registeredBy',
  'requiresAttributes',
  'revision',
  'status',
  'taskDefinitionArn',
];

/**
 * @param {object} options
 * @param {string} options.cluster
 * @param {string} options.image
 * @param {(...args: string[]) => Promise<any>} options.ecs Runs an `aws ecs` command and returns its JSON.
 * @param {(ms: number) => Promise<unknown>} [options.wait]
 * @param {(message: string) => void} [options.log]
 * @returns {Promise<{ runningCount: number }>}
 */
export async function deploy({ cluster, image, ecs, wait = sleep, log = console.log }) {
  const describeService = async () => {
    const { services } = await ecs(
      'describe-services',
      '--cluster',
      cluster,
      '--services',
      serviceName,
    );
    if (services.length !== 1) throw new Error(`Service ${serviceName} not found in ${cluster}`);
    return services[0];
  };

  /** Copies the newest settings, including changes made by Terraform, with another image. */
  const registerVersion = async (family) => {
    const { taskDefinition } = await ecs('describe-task-definition', '--task-definition', family);
    const input = Object.fromEntries(
      Object.entries(taskDefinition).filter(([field]) => !readOnlyFields.includes(field)),
    );
    input.containerDefinitions = input.containerDefinitions.map((c) => ({ ...c, image }));
    const registered = await ecs(
      'register-task-definition',
      '--cli-input-json',
      JSON.stringify(input),
    );
    return registered.taskDefinition.taskDefinitionArn;
  };

  const migrate = async ({ networkConfiguration }) => {
    const taskDefinition = await registerVersion(`${cluster}-migrate`);
    const request = { cluster, taskDefinition, launchType: 'FARGATE', networkConfiguration };
    const started = await ecs('run-task', '--cli-input-json', JSON.stringify(request));
    if (started.tasks.length !== 1) {
      throw new Error(`Migration did not start: ${started.failures?.[0]?.reason ?? 'unknown'}`);
    }

    const { taskArn } = started.tasks[0];
    for (let waited = 0; waited <= migrationTimeoutMs; waited += pollMs) {
      const { tasks } = await ecs('describe-tasks', '--cluster', cluster, '--tasks', taskArn);
      const task = tasks[0];
      if (task?.lastStatus === 'STOPPED') {
        // The exit code is missing when the container never started.
        if (task.containers[0].exitCode === 0) return;
        throw new Error(`Migration failed: ${task.stoppedReason}. See the migrate log stream`);
      }
      await wait(pollMs);
    }
    throw new Error('Migration timed out. It may still be running');
  };

  /**
   * `aws ecs wait services-stable` also succeeds after ECS has rolled back, so this follows
   * the new version itself.
   */
  const updateApi = async () => {
    const taskDefinition = await registerVersion(`${cluster}-${serviceName}`);
    const request = { cluster, service: serviceName, taskDefinition };
    await ecs('update-service', '--cli-input-json', JSON.stringify(request));

    let seen = false;
    for (let waited = 0; waited <= rolloutTimeoutMs; waited += pollMs) {
      const service = await describeService();
      const deployment = service.deployments.find((d) => d.taskDefinition === taskDefinition);
      if (deployment?.rolloutState === 'COMPLETED' && deployment.status === 'PRIMARY') {
        return { runningCount: deployment.runningCount };
      }
      // It can take a moment to appear. Disappearing afterwards means it was replaced.
      if (deployment?.rolloutState === 'FAILED' || (seen && !deployment)) {
        throw new Error('The new version failed, and ECS returned to the previous one');
      }
      seen ||= deployment !== undefined;
      await wait(pollMs);
    }
    throw new Error('Deployment timed out. Check the service events in ECS');
  };

  const service = await describeService();
  log('Running migrations');
  await migrate(service);
  log('Migrations complete. Updating the API');
  const result = await updateApi();
  log(`Deployment complete. Running tasks: ${result.runningCount}`);
  return result;
}

async function runEcs(...args) {
  const { stdout } = await promisify(execFile)('aws', ['ecs', ...args, '--output', 'json'], {
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(stdout);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cluster, image] = process.argv.slice(2);
  if (!cluster || !image) {
    console.error('Usage: node scripts/deploy-ecs.mjs <cluster> <image>');
    process.exit(2);
  }
  try {
    const { runningCount } = await deploy({ cluster, image, ecs: runEcs });
    if (runningCount === 0) {
      console.log(
        '::warning::No API task is running, because desired_count is 0. Nothing was verified.',
      );
    }
  } catch (error) {
    // Failed AWS commands put the reason in stderr. The full error repeats the whole command.
    console.error(error.stderr?.trim() || error.message);
    process.exitCode = 1;
  }
}
