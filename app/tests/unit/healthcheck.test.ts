import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const script = fileURLToPath(new URL('../../src/healthcheck.ts', import.meta.url));

/** Runs the check as a separate process, as the container runtime does. */
async function runAgainst(status: number | 'stopped'): Promise<number | null> {
  const server = createServer((req, res) => {
    res.writeHead(req.url === '/health' && status !== 'stopped' ? status : 404).end();
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;

  if (status === 'stopped') {
    server.close();
    await once(server, 'close');
  }
  const child = spawn(process.execPath, [script], {
    env: { ...process.env, PORT: String(port) },
  });
  const [exitCode] = (await once(child, 'exit')) as [number | null];
  server.close();
  return exitCode;
}

describe('container health check', () => {
  it.each([
    ['passes when the API is healthy', 200, 0],
    ['fails when the API returns an error', 500, 1],
    ['fails when nothing is listening', 'stopped', 1],
  ] as const)('%s', async (_name, status, expected) => {
    expect(await runAgainst(status)).toBe(expected);
  });
});
