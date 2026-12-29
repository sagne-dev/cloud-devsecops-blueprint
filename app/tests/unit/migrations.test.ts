import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findBreakingChanges } from '../helpers/migration-rules.ts';

const directory = new URL('../../migrations/', import.meta.url);

describe('migrations', () => {
  it.each(readdirSync(directory))('%s works with the previous version', (file) => {
    expect(findBreakingChanges(readFileSync(new URL(file, directory), 'utf8'))).toEqual([]);
  });
});

describe('findBreakingChanges', () => {
  it.each([
    'DROP TABLE notes;',
    'ALTER TABLE notes DROP COLUMN body;',
    'ALTER TABLE notes RENAME COLUMN body TO text;',
    'ALTER TABLE notes ALTER COLUMN title TYPE varchar(50);',
    'ALTER TABLE notes ALTER COLUMN title SET NOT NULL;',
    'ALTER TABLE notes ADD COLUMN pinned boolean NOT NULL;',
    'truncate notes;',
  ])('rejects: %s', (sql) => {
    expect(findBreakingChanges(sql)).toHaveLength(1);
  });

  it.each([
    'ALTER TABLE notes ADD COLUMN pinned boolean;',
    'ALTER TABLE notes ADD COLUMN pinned boolean NOT NULL DEFAULT false;',
    '-- This does not DROP TABLE notes\nSELECT 1;',
    'SELECT 1;\n-- Down Migration\nDROP TABLE notes;',
    '-- breaking-change: unused since version abc\nALTER TABLE notes DROP COLUMN body;',
  ])('accepts: %s', (sql) => {
    expect(findBreakingChanges(sql)).toEqual([]);
  });
});
