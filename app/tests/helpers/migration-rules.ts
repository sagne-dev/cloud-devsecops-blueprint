// Changes that break the previous version of the API, which keeps running during a
// deployment and again after a rollback. docs/database-migrations.md explains each one.
const rules: [name: string, pattern: RegExp][] = [
  ['drops a table', /\bDROP\s+TABLE\b/i],
  ['drops a column', /\bDROP\s+COLUMN\b/i],
  ['renames something', /\bRENAME\b/i],
  ['changes a column type', /\bALTER\s+COLUMN\s+\S+\s+(SET\s+DATA\s+)?TYPE\b/i],
  ['makes a column required', /\bSET\s+NOT\s+NULL\b/i],
  [
    'adds a required column without a default',
    /\bADD\s+COLUMN\b(?=[^,;]*\bNOT\s+NULL\b)(?![^,;]*\bDEFAULT\b)/i,
  ],
  ['deletes all rows', /\bTRUNCATE\b/i],
];

/** Returns the breaking changes in the "up" part, unless the file declares them on purpose. */
export function findBreakingChanges(migration: string): string[] {
  if (/^-- breaking-change: \S/m.test(migration)) return [];
  const [up = ''] = migration.split(/^-- Down Migration/m);
  const statements = up.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  return rules.filter(([, pattern]) => pattern.test(statements)).map(([name]) => name);
}
