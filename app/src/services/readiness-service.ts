import type { Pool } from 'pg';
import type { Logger } from 'pino';

export interface ReadinessService {
  isReady(): Promise<boolean>;
}

export function createReadinessService(
  database: Pick<Pool, 'query'>,
  logger: Logger,
): ReadinessService {
  return {
    async isReady() {
      try {
        await database.query('SELECT 1');
        return true;
      } catch (error) {
        logger.warn({ err: error }, 'Readiness check failed: database unavailable');
        return false;
      }
    },
  };
}
