import type { Logger } from 'pino';
import { createLogger } from '../../src/utils/logger.ts';

/** A real logger whose output is kept in memory, for checking what gets logged. */
export function createCapturingLogger(): { logger: Logger; output: () => string } {
  const lines: string[] = [];
  const logger = createLogger('trace', {
    write: (line) => {
      lines.push(line);
    },
  });
  return { logger, output: () => lines.join('') };
}
