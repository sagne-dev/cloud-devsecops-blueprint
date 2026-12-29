// Run with: node --test "scripts/*.test.mjs"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deploy } from './deploy-ecs.mjs';

const network = { awsvpcConfiguration: { subnets: ['subnet-1'], assignPublicIp: 'ENABLED' } };

/**
 * Imitates the parts of ECS that the script uses.
 * `rollout` lists what each check of the service reports about the new version.
 */
function fakeEcs({ exitCode = 0, started = true, rollout = ['COMPLETED'], runningCount = 1 } = {}) {
  const calls = [];
  const registered = [];
  let updatedTo;

  const ecs = async (command, ...args) => {
    const json = args[0] === '--cli-input-json' ? JSON.parse(args[1]) : undefined;
    calls.push(command);
    switch (command) {
      case 'describe-services': {
        const state = updatedTo && (rollout.length > 1 ? rollout.shift() : rollout[0]);
        const deployments = [
          { status: 'ACTIVE', taskDefinition: 'old', rolloutState: 'COMPLETED' },
        ];
        if (state && state !== 'missing') {
          const status = state === 'FAILED' ? 'ACTIVE' : 'PRIMARY';
          deployments.push({
            status,
            taskDefinition: updatedTo,
            rolloutState: state,
            runningCount,
          });
        }
        return { services: [{ networkConfiguration: network, deployments }] };
      }
      case 'describe-task-definition':
        return {
          taskDefinition: {
            family: args[1],
            revision: 7,
            status: 'ACTIVE',
            taskDefinitionArn: `${args[1]}:7`,
            memory: '512',
            containerDefinitions: [{ name: 'x', image: 'old', user: '65532:65532' }],
          },
        };
      case 'register-task-definition':
        registered.push(json);
        return { taskDefinition: { taskDefinitionArn: `${json.family}:8` } };
      case 'run-task':
        assert.equal(json.taskDefinition, 'test-migrate:8');
        assert.deepEqual(json.networkConfiguration, network);
        return started
          ? { tasks: [{ taskArn: 'task' }], failures: [] }
          : { tasks: [], failures: [{ reason: 'RESOURCE:CPU' }] };
      case 'describe-tasks':
        return {
          tasks: [{ lastStatus: 'STOPPED', stoppedReason: 'exited', containers: [{ exitCode }] }],
        };
      case 'update-service':
        updatedTo = json.taskDefinition;
        return {};
      default:
        throw new Error(`Unexpected command: ${command}`);
    }
  };
  return { ecs, calls, registered };
}

const run = (fake) =>
  deploy({ cluster: 'test', image: 'new', ecs: fake.ecs, wait: async () => {}, log: () => {} });

test('migrates first, then updates the API', async () => {
  const fake = fakeEcs({ rollout: ['missing', 'IN_PROGRESS', 'COMPLETED'] });
  assert.deepEqual(await run(fake), { runningCount: 1 });
  assert(fake.calls.indexOf('run-task') < fake.calls.indexOf('update-service'));
});

test('changes only the image and keeps other settings', async () => {
  const fake = fakeEcs();
  await run(fake);
  assert.deepEqual(fake.registered[1], {
    family: 'test-api',
    memory: '512',
    containerDefinitions: [{ name: 'x', image: 'new', user: '65532:65532' }],
  });
});

for (const [name, options, message] of [
  ['migration fails', { exitCode: 1 }, /Migration failed/],
  ['migration container never starts', { exitCode: null }, /Migration failed/],
  ['migration cannot be scheduled', { started: false }, /RESOURCE:CPU/],
]) {
  test(`leaves the API alone when ${name}`, async () => {
    const fake = fakeEcs(options);
    await assert.rejects(run(fake), message);
    assert(!fake.calls.includes('update-service'));
  });
}

test('reports a rollback as a failure', async () => {
  await assert.rejects(
    run(fakeEcs({ rollout: ['IN_PROGRESS', 'FAILED'] })),
    /returned to the previous/,
  );
  await assert.rejects(
    run(fakeEcs({ rollout: ['IN_PROGRESS', 'missing'] })),
    /returned to the previous/,
  );
});

test('gives up when a deployment never finishes', async () => {
  await assert.rejects(run(fakeEcs({ rollout: ['IN_PROGRESS'] })), /timed out/);
});

test('reports when no task is running', async () => {
  assert.deepEqual(await run(fakeEcs({ runningCount: 0 })), { runningCount: 0 });
});
