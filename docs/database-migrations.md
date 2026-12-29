# Database Migrations

## The rule

Every migration must work with the **previous** version of the API, for two reasons:

- During a deployment, the migration runs first and the old version keeps serving requests.
- A rollback returns to the old version, but **does not undo the migration**.

`/ready` does not detect this problem: it checks the connection, not the tables. In a local test, a column was renamed under a running API. `/ready` still returned 200 while every request for notes failed with 500.

## Change the schema in steps

Example: replacing the column `title` with `heading`.

| Deployment | Migration | API |
|---|---|---|
| 1 | Add `heading`, optional | Writes both columns, reads `title` |
| 2 | Copy old values to `heading` | Reads `heading`, still writes both |
| 3 | Make `title` optional | Stops using `title` |
| 4 | Drop `title`, once a rollback to deployment 2 is no longer needed | No change |

| Change | Safe in one deployment? |
|---|---|
| Add a table, an optional column, or a column with a default | Yes |
| Rename or drop a table or column, or change its type | No. Use the steps above |
| Make a column required | Only when all versions already fill it |
| Add an index | Yes, but writes to the table wait until it is built. On a large table use `CREATE INDEX CONCURRENTLY`, which cannot run in a transaction |

## Safeguards

- **A unit test rejects breaking changes** (`app/tests/unit/migrations.test.ts`). It searches for known patterns, so it can miss some. It does not replace a review.
- **Migrations wait at most 5 seconds for a locked table**, then fail. Otherwise, all later requests for that table would queue behind them. Run the deployment again when the table is free.
- **All pending migrations run in one transaction**, so a failure leaves nothing half done.

For step 4, state in the migration why it is safe. The test then accepts it:

```sql
-- breaking-change: no version since <commit> uses title
ALTER TABLE notes DROP COLUMN title;
```

## If a migration causes problems

1. Prefer a new migration that corrects the problem. Do not edit one that has already run.
2. Return to the previous API version only if it works with the new schema.
3. If data was lost, follow `docs/recovery.md`.

The `Down Migration` sections are for development. Never run them on data that matters, because they delete it.
