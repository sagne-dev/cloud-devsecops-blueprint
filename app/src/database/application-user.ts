import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import pg from 'pg';
import type { DatabaseConfig, DatabaseCredentials } from '../config/config.ts';
import { toClientConfig } from './pool.ts';

/**
 * Builds the SCRAM-SHA-256 verifier that PostgreSQL stores (RFC 5802).
 * PostgreSQL logs statements that fail, so sending the password itself could leak it.
 */
function toScramVerifier(password: string): string {
  const iterations = 4096;
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const hmac = (value: string) => createHmac('sha256', salted).update(value).digest();
  const storedKey = createHash('sha256').update(hmac('Client Key')).digest('base64');
  const serverKey = hmac('Server Key').toString('base64');
  return `SCRAM-SHA-256$${iterations}:${salt.toString('base64')}$${storedKey}:${serverKey}`;
}

/**
 * Creates or updates the user the API runs as. It can read and write rows, but cannot
 * change the schema. Safe to repeat: running it after every migration covers new tables,
 * and applies a changed password.
 */
export async function grantApplicationAccess(
  owner: DatabaseConfig,
  application: DatabaseCredentials,
): Promise<void> {
  if (application.user === owner.user) {
    throw new Error('The application user must not be the database owner');
  }

  const client = new pg.Client(toClientConfig(owner));
  await client.connect();
  try {
    const user = client.escapeIdentifier(application.user);
    const verifier = client.escapeLiteral(toScramVerifier(application.password));

    await client.query('BEGIN');
    const existing = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [
      application.user,
    ]);
    if (existing.rowCount === 0) await client.query(`CREATE ROLE ${user} LOGIN`);
    await client.query(`ALTER ROLE ${user} PASSWORD ${verifier}`);
    await client.query(`GRANT USAGE ON SCHEMA public TO ${user}`);
    await client.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${user}`,
    );
    await client.query(`REVOKE ALL ON schema_migrations FROM ${user}`);
    await client.query('COMMIT');
  } finally {
    // Closing the connection also rolls back an unfinished transaction.
    await client.end();
  }
}
