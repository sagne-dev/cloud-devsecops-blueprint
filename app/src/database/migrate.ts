import { loadConfig } from '../config/config.ts';
import { createLogger } from '../utils/logger.ts';
import { runMigrations } from './migrations.ts';

// Run as a separate step before a deployment, never from server startup:
// otherwise several containers could try to migrate at the same time.
const logger = createLogger('info');
try {
  const applied = await runMigrations(loadConfig(process.env).database, logger);
  logger.info({ applied }, 'Migrations complete');
} catch (error) {
  logger.fatal({ err: error }, 'Migration failed');
  process.exitCode = 1;
}
