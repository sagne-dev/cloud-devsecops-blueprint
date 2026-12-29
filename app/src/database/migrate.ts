import { loadApplicationCredentials, loadConfig } from '../config/config.ts';
import { createLogger } from '../utils/logger.ts';
import { grantApplicationAccess } from './application-user.ts';
import { runMigrations } from './migrations.ts';

// Run as a separate step before a deployment, never from server startup:
// otherwise several containers could try to migrate at the same time.
const logger = createLogger('info');
try {
  const { database } = loadConfig(process.env);
  const application = loadApplicationCredentials(process.env);

  const applied = await runMigrations(database, logger);
  if (application) await grantApplicationAccess(database, application);
  logger.info({ applied, applicationUser: application?.user }, 'Migrations complete');
} catch (error) {
  logger.fatal({ err: error }, 'Migration failed');
  process.exitCode = 1;
}
