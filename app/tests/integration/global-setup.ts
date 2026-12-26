import pg from 'pg';
import { runMigrations } from '../../src/database/migrations.ts';
import { toClientConfig } from '../../src/database/pool.ts';
import { createLogger } from '../../src/utils/logger.ts';
import { testDatabase } from './database.ts';

/** Recreates the test database, so every run also tests the migrations from scratch. */
export default async function setup(): Promise<void> {
  const admin = new pg.Client({ ...toClientConfig(testDatabase), database: 'postgres' });
  await admin.connect();
  try {
    await admin.query('DROP DATABASE IF EXISTS app_test WITH (FORCE)');
    await admin.query('CREATE DATABASE app_test');
  } finally {
    await admin.end();
  }
  await runMigrations(testDatabase, createLogger('warn'));
}
