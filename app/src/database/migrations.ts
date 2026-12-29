import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import type { Logger } from 'pino';
import type { DatabaseConfig } from '../config/config.ts';
import { toClientConfig } from './pool.ts';

// Resolves to app/migrations from both src/database and dist/database.
const migrationsDirectory = fileURLToPath(new URL('../../migrations', import.meta.url));

/** Applies pending migrations. An advisory lock stops concurrent runs from overlapping. */
export async function runMigrations(config: DatabaseConfig, logger: Logger): Promise<string[]> {
  const applied = await runner({
    // A schema change waiting for a table lock blocks every later query on that table.
    // Giving up keeps the API responsive, and the migration can be run again.
    databaseUrl: { ...toClientConfig(config), lock_timeout: 5_000 },
    dir: migrationsDirectory,
    direction: 'up',
    migrationsTable: 'schema_migrations',
    logger: {
      debug: (message) => {
        logger.debug(message);
      },
      info: (message) => {
        logger.debug(message);
      },
      warn: (message) => {
        logger.warn(message);
      },
      error: (message) => {
        logger.error(message);
      },
    },
  });
  return applied.map((migration) => migration.name);
}
