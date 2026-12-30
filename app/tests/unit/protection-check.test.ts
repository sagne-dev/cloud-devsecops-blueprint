import { expect, it } from 'vitest';

// Deliberately failing: proves that GitHub refuses to merge a red pull request. Never merge this.
it('fails on purpose', () => {
  expect('failing').toBe('passing');
});
