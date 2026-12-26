import type { RequestHandler } from 'express';
import type { ReadinessService } from '../services/readiness-service.ts';

export interface HealthController {
  readonly health: RequestHandler;
  readonly ready: RequestHandler;
}

export function createHealthController(readiness: ReadinessService): HealthController {
  return {
    // Deliberately ignores the database: restarting containers does not fix an outage.
    health: (_req, res) => {
      res.json({ status: 'ok' });
    },
    ready: async (_req, res) => {
      const ready = await readiness.isReady();
      res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
    },
  };
}
