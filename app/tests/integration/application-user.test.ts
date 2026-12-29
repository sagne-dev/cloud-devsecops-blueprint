import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DatabaseConfig } from '../../src/config/config.ts';
import { grantApplicationAccess } from '../../src/database/application-user.ts';
import { runMigrations } from '../../src/database/migrations.ts';
import { toClientConfig } from '../../src/database/pool.ts';
import { createLogger } from '../../src/utils/logger.ts';
import { testDatabase } from './database.ts';

// Like the RDS master user, this owner can create roles but is not a superuser.
const owner: DatabaseConfig = {
  ...testDatabase,
  name: 'app_test_access',
  user: 'app_test_owner',
  password: 'owner-password',
};
const application = { user: 'app_test_runtime', password: "it's a 'quoted' password" };

async function query(config: DatabaseConfig, ...statements: string[]): Promise<pg.QueryResult[]> {
  const client = new pg.Client(toClientConfig(config));
  await client.connect();
  try {
    const results: pg.QueryResult[] = [];
    for (const statement of statements) results.push(await client.query(statement));
    return results;
  } finally {
    await client.end();
  }
}

const asAdmin = (...statements: string[]) =>
  query({ ...testDatabase, name: 'postgres' }, ...statements);
const asApplication = (statement: string, password = application.password) =>
  query({ ...owner, user: application.user, password }, statement);

const cleanUp = () =>
  asAdmin(
    'DROP DATABASE IF EXISTS app_test_access WITH (FORCE)',
    'DROP ROLE IF EXISTS app_test_runtime',
    'DROP ROLE IF EXISTS app_test_owner',
  );

beforeAll(async () => {
  await cleanUp();
  await asAdmin(
    `CREATE ROLE app_test_owner LOGIN CREATEROLE PASSWORD '${owner.password}'`,
    'CREATE DATABASE app_test_access OWNER app_test_owner',
  );
  await runMigrations(owner, createLogger('warn'));
  await grantApplicationAccess(owner, application);
});
afterAll(cleanUp);

describe('application database user', () => {
  it('can read and write rows', async () => {
    await asApplication("INSERT INTO notes (title, body) VALUES ('a', '')");
    const [result] = await asApplication('SELECT title FROM notes');
    expect(result?.rows).toEqual([{ title: 'a' }]);
  });

  it.each([
    'DROP TABLE notes',
    'ALTER TABLE notes ADD COLUMN extra text',
    'TRUNCATE notes',
    'CREATE TABLE other (id int)',
    'SELECT * FROM schema_migrations',
    'CREATE ROLE another',
  ])('cannot run: %s', async (statement) => {
    // 42501 is insufficient_privilege, so a typo in the SQL would not pass this test.
    await expect(asApplication(statement)).rejects.toMatchObject({ code: '42501' });
  });

  it('gets access to new tables, and a changed password, on the next run', async () => {
    await query(owner, 'CREATE TABLE later (id int)');
    await expect(asApplication('SELECT * FROM later')).rejects.toMatchObject({ code: '42501' });

    await grantApplicationAccess(owner, { ...application, password: 'rotated' });

    await asApplication('SELECT * FROM later', 'rotated');
    await expect(asApplication('SELECT 1')).rejects.toMatchObject({ code: '28P01' });
    await grantApplicationAccess(owner, application);
  });

  it('refuses to use the owner as the application user', async () => {
    await expect(grantApplicationAccess(owner, owner)).rejects.toThrow(
      /must not be the database owner/,
    );
  });
});
