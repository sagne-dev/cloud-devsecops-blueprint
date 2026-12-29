import pg from 'pg';
import { expect, it } from 'vitest';
import { runMigrations } from '../../src/database/migrations.ts';
import { toClientConfig } from '../../src/database/pool.ts';
import { createLogger } from '../../src/utils/logger.ts';
import { testDatabase } from './database.ts';

it('stops waiting for a locked table instead of blocking the API', async () => {
  const client = new pg.Client(toClientConfig(testDatabase));
  await client.connect();
  try {
    await client.query('BEGIN; LOCK TABLE schema_migrations IN ACCESS EXCLUSIVE MODE');
    await expect(runMigrations(testDatabase, createLogger('silent'))).rejects.toThrow(
      /lock timeout/,
    );
  } finally {
    await client.end();
  }
}, 15_000);
