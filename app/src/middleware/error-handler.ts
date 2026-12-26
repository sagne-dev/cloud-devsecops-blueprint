import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, NotFoundError } from '../utils/errors.ts';

export const notFoundHandler: RequestHandler = () => {
  throw new NotFoundError('Route not found');
};

/** Converts body-parser and router failures (such as malformed JSON) into client errors. */
function fromHttpError(error: unknown): AppError | undefined {
  if (!(error instanceof Error) || !('status' in error)) return undefined;
  const { status } = error;
  if (typeof status !== 'number' || status < 400 || status > 499) return undefined;
  return status === 413
    ? new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large')
    : new AppError(status, 'BAD_REQUEST', 'The request could not be processed');
}

// Express identifies error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const known = error instanceof AppError ? error : fromHttpError(error);
  if (!known) req.log.error({ err: error }, 'Unhandled error');

  const { status, code, message, details } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  res.status(status).json({ error: { code, message, details, requestId: req.id } });
};
