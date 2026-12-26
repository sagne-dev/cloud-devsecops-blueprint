import { readFileSync } from 'node:fs';
import pg from 'pg';
import type { Logger } from 'pino';
import type { DatabaseConfig } from '../config/config.ts';

export function toClientConfig(config: DatabaseConfig): pg.ClientConfig {
  return {
    host: config.host,
    port: config.port,
    database: config.name,
    user: config.user,
    password: config.password,
    connectionTimeoutMillis: 3_000,
    ssl:
      config.sslMode === 'disable'
        ? false
        : {
            rejectUnauthorized: true,
            ...(config.sslCaPath && { ca: readFileSync(config.sslCaPath, 'utf8') }),
          },
  };
}

export function createPool(config: DatabaseConfig, logger: Logger): pg.Pool {
  const pool = new pg.Pool({
    ...toClientConfig(config),
    max: 10,
    idleTimeoutMillis: 30_000,
    // Applied to API queries only: migrations may legitimately run for longer.
    statement_timeout: 5_000,
    query_timeout: 6_000,
  });
  // Without a listener, losing an idle connection would crash the process.
  pool.on('error', (error) => {
    logger.error({ err: error }, 'Idle database connection failed');
  });
  return pool;
}
