import pg from 'pg';
import { loadConfig } from '../config/config.ts';
import { createLogger } from '../utils/logger.ts';
import { toClientConfig } from './pool.ts';

// Shows how complete a restored database is, without printing user data. It runs in AWS as
// a one-off task, because the database cannot be reached from outside (docs/recovery.md).
const logger = createLogger('info');
try {
  const { database } = loadConfig(process.env);
  const client = new pg.Client({ ...toClientConfig(database), statement_timeout: 60_000 });
  await client.connect();
  try {
    const { rows } = await client.query<{ notes: string; newest: Date | null }>(
      'SELECT count(*) AS notes, max(created_at) AS newest FROM notes',
    );
    logger.info({ host: database.host, ...rows[0] }, 'Database contents');
  } finally {
    await client.end();
  }
} catch (error) {
  logger.fatal({ err: error }, 'Database inspection failed');
  process.exitCode = 1;
}
