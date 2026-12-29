// Checks a built image the way a container platform would run it.
// Usage: node scripts/verify-image.mjs <image>
// Needs only Docker and Node, so it works on Windows, Linux and in CI.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';

const image = process.argv[2];
if (!image) {
  console.error('Usage: node scripts/verify-image.mjs <image>');
  process.exit(2);
}

const run = promisify(execFile);
const docker = async (...args) => (await run('docker', args, { timeout: 30_000 })).stdout.trim();

// Nothing listens on port 1, so these checks also cover an unreachable database.
const databaseSettings = Object.entries({
  DB_HOST: '127.0.0.1',
  DB_PORT: '1',
  DB_NAME: 'none',
  DB_USER: 'none',
  DB_PASSWORD: 'not-a-secret',
  DB_SSL_MODE: 'disable',
}).flatMap(([name, value]) => ['--env', `${name}=${value}`]);

const hardening = ['--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges'];

/** Runs a JavaScript expression inside the image and returns its JSON result. */
async function evaluate(expression) {
  const code = `console.log(JSON.stringify(${expression}))`;
  return JSON.parse(
    await docker('run', '--rm', '--entrypoint=/nodejs/bin/node', image, '-e', code),
  );
}

async function checkUser() {
  assert.notEqual(await evaluate('process.getuid()'), 0, 'container runs as root');
}

async function checkContents() {
  const files = await evaluate('fs.readdirSync("/app").sort()');
  assert.deepEqual(files, ['certs', 'dist', 'migrations', 'node_modules', 'package.json']);

  const packages = await evaluate('fs.readdirSync("/app/node_modules")');
  for (const name of ['typescript', 'vitest', 'eslint']) {
    assert(!packages.includes(name), `development package ${name} is in the image`);
  }
}

async function checkInvalidConfiguration() {
  // Detached, so a container that wrongly keeps running can still be removed.
  const id = await docker('run', '--detach', image);
  try {
    const exitCode = await docker('wait', id).catch(() => 'still running');
    assert.equal(exitCode, '1', 'must exit with code 1 when settings are missing');
  } finally {
    await docker('rm', '--force', id);
  }
}

async function waitUntilHealthy(id) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const status = await docker('inspect', '--format={{.State.Health.Status}}', id);
    if (status === 'healthy') return;
    await sleep(500);
  }
  throw new Error('container did not become healthy');
}

async function checkLifecycle() {
  const id = await docker(
    'run',
    '--detach',
    '--publish=127.0.0.1::3000',
    ...hardening,
    ...databaseSettings,
    image,
  );
  try {
    await waitUntilHealthy(id);
    const address = await docker('port', id, '3000/tcp');
    const status = async (path) => (await fetch(`http://${address}${path}`)).status;
    assert.equal(await status('/health'), 200);
    assert.equal(await status('/ready'), 503, 'must not be ready without a database');

    // `docker stop` sends SIGTERM, then SIGKILL (exit code 137) if the process ignores it.
    await docker('stop', '--time=10', id);
    assert.equal(await docker('inspect', '--format={{.State.ExitCode}}', id), '0');
  } finally {
    await docker('rm', '--force', id);
  }
}

const checks = {
  'runs as a non-root user': checkUser,
  'contains only production files': checkContents,
  'refuses to start without configuration': checkInvalidConfiguration,
  'becomes healthy, serves requests and stops cleanly': checkLifecycle,
};

const results = await Promise.allSettled(Object.values(checks).map((check) => check()));
Object.keys(checks).forEach((name, index) => {
  const { status, reason } = results[index];
  console.log(`${status === 'fulfilled' ? 'PASS' : 'FAIL'}  ${name}`);
  if (reason) {
    console.error(reason);
    process.exitCode = 1;
  }
});
