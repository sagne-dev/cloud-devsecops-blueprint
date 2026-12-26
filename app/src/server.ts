import { createServer } from 'node:http';
import type { Logger } from 'pino';
import { createApp } from './app.ts';
import { loadConfig } from './config/config.ts';
import { createPool } from './database/pool.ts';
import { createPostgresNoteRepository } from './repositories/note-repository.ts';
import { createNoteService } from './services/note-service.ts';
import { createReadinessService } from './services/readiness-service.ts';
import { createLogger } from './utils/logger.ts';

// Must finish inside the 30 seconds ECS allows by default before killing a container.
const shutdownTimeoutMs = 20_000;

function start(logger: Logger): void {
  const config = loadConfig(process.env);
  logger.level = config.logLevel;

  const pool = createPool(config.database, logger);
  const app = createApp({
    logger,
    noteService: createNoteService(createPostgresNoteRepository(pool)),
    readinessService: createReadinessService(pool, logger),
  });

  const server = createServer(app);
  // Longer than the load balancer's 60-second idle timeout, so it never reuses a
  // connection that this server has just closed.
  server.keepAliveTimeout = 65_000;

  server.on('error', (error) => {
    logger.fatal({ err: error }, 'HTTP server failed');
    process.exit(1);
  });
  server.listen(config.port, () => {
    logger.info({ port: config.port, environment: config.environment }, 'Server listening');
  });

  let shuttingDown = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down');

    setTimeout(() => {
      logger.error('Shutdown timed out');
      process.exit(1);
    }, shutdownTimeoutMs).unref();

    // Stop accepting requests, let current ones finish, then close the database pool.
    server.close(() => {
      pool.end().then(
        () => {
          logger.info('Shutdown complete');
        },
        (error: unknown) => {
          logger.error({ err: error }, 'Failed to close the database pool');
          process.exitCode = 1;
        },
      );
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

const logger = createLogger('info');
try {
  start(logger);
} catch (error) {
  logger.fatal({ err: error }, 'Startup failed');
  process.exitCode = 1;
}
