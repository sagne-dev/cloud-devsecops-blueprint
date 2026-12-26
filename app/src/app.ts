import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { createHealthController } from './controllers/health-controller.ts';
import { createNoteController } from './controllers/note-controller.ts';
import { errorHandler, notFoundHandler } from './middleware/error-handler.ts';
import { createRequestLogger } from './middleware/request-logger.ts';
import { createHealthRoutes } from './routes/health-routes.ts';
import { createNoteRoutes } from './routes/note-routes.ts';
import type { NoteService } from './services/note-service.ts';
import type { ReadinessService } from './services/readiness-service.ts';

export interface AppDependencies {
  readonly logger: Logger;
  readonly noteService: NoteService;
  readonly readinessService: ReadinessService;
}

/** Builds the app without opening a port, so tests can use it directly. */
export function createApp({ logger, noteService, readinessService }: AppDependencies): Express {
  const app = express();

  app.use(createRequestLogger(logger));
  // No CORS headers are sent, so browsers block other origins from reading responses.
  app.use(helmet());
  app.use(express.json({ limit: '64kb' }));

  app.use(createHealthRoutes(createHealthController(readinessService)));
  app.use('/notes', createNoteRoutes(createNoteController(noteService)));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
