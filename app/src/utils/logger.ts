import { type DestinationStream, type Logger, pino } from 'pino';

/**
 * Logs only known-safe error fields. PostgreSQL errors carry extra properties
 * such as `detail`, which can contain the row values that caused the failure.
 */
function serializeError(error: unknown): unknown {
  if (!(error instanceof Error)) return { type: typeof error };
  return {
    type: error.name,
    message: error.message,
    stack: error.stack,
    ...('code' in error && { code: error.code }),
  };
}

export function createLogger(level: string, destination?: DestinationStream): Logger {
  return pino(
    {
      level,
      serializers: { err: serializeError },
      // A safety net. The main control is not passing secrets to the logger.
      redact: {
        paths: ['password', '*.password', 'token', '*.token', 'authorization', '*.authorization'],
        censor: '[REDACTED]',
      },
    },
    destination,
  );
}
