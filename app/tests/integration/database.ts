import { loadConfig } from '../../src/config/config.ts';

/**
 * Defaults match compose.yaml. CI can override the server with TEST_DB_*.
 * The name is fixed because the tests erase this database's contents.
 */
export const testDatabase = loadConfig({
  DB_HOST: process.env.TEST_DB_HOST ?? '127.0.0.1',
  DB_PORT: process.env.TEST_DB_PORT ?? '5433',
  DB_USER: process.env.TEST_DB_USER ?? 'app',
  DB_PASSWORD: process.env.TEST_DB_PASSWORD ?? 'local-dev-only',
  DB_NAME: 'app_test',
  DB_SSL_MODE: 'disable',
}).database;
