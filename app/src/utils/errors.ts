export interface ErrorDetail {
  readonly path: string;
  readonly message: string;
}

/** An expected failure whose message is safe to return to the client. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: readonly ErrorDetail[] | undefined;

  constructor(status: number, code: string, message: string, details?: readonly ErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(details: readonly ErrorDetail[]) {
    super(400, 'VALIDATION_ERROR', 'The request is invalid', details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, 'NOT_FOUND', message);
  }
}
