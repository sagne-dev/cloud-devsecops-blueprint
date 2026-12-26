import { describe, expect, it } from 'vitest';
import { createCapturingLogger } from '../helpers/log-capture.ts';

describe('logger', () => {
  it('redacts sensitive fields', () => {
    const { logger, output } = createCapturingLogger();
    logger.info({ password: 'hunter2', database: { password: 'hunter2' } }, 'test');
    expect(output()).toContain('[REDACTED]');
    expect(output()).not.toContain('hunter2');
  });

  it('drops database error fields that can contain row data', () => {
    const { logger, output } = createCapturingLogger();
    const error = Object.assign(new Error('duplicate key'), {
      code: '23505',
      detail: 'Key (email)=(person@example.com) already exists.',
    });
    logger.error({ err: error }, 'test');
    expect(output()).toContain('23505');
    expect(output()).not.toContain('person@example.com');
  });
});
