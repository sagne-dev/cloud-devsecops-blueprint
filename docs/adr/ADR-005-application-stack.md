# ADR-005: Keep the sample API small and explicit

- Status: Accepted
- Date: 2026-12-26

## Context

The API exists to demonstrate delivery and operations. It should be realistic, but easy to read in full.

## Decision

- **Express 5** for HTTP, with separate routes, controllers, services and repositories.
- **`pg` with parameterized SQL** instead of an ORM. One table does not justify one.
- **`node-pg-migrate`** with plain SQL migrations. It records what has run and takes a lock while running.
- **`zod`** for validating configuration and requests.
- **`pino` and `pino-http`** for structured logs, and **`helmet`** for security headers.
- **Node 24 runs TypeScript directly in development**, so no extra runner is needed. Production runs compiled JavaScript.
- **Separate `DB_*` variables** instead of one connection URL. ECS can inject individual fields of a secret.
- **Migrations are a separate command**, never part of server startup, so several containers cannot race.
- **`/health` ignores the database; `/ready` checks it.** The load balancer and container checks will use `/health`. If they used `/ready`, a database outage would make ECS replace healthy containers.

## Consequences

- SQL is visible and easy to review, but row types are asserted by hand and covered by integration tests.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
- Dependencies use caret ranges with a committed lockfile. Install with `npm ci`; upgrade deliberately and rerun all checks.
