# Testing Strategy

## Application

- Unit tests for services and utility functions.
- Integration tests for HTTP routes and persistence boundaries.
- Configuration validation tests.
- Health/readiness endpoint tests.
- Error handling and input validation tests.

## Docker

- Image build test.
- Verify runtime user is non-root.
- Verify container starts and health endpoint responds.
- Scan final image for vulnerabilities and secrets.

## Terraform

- `terraform fmt -check`.
- `terraform validate`.
- Static security/policy checks.
- Plan review for staging and production.
- Verify no public database ingress and expected encryption/network settings.
- Use disposable sandbox accounts for apply/destroy tests only with approval.

## CI/CD

- Verify pull request workflow runs without AWS credentials.
- Verify failed tests block merge.
- Verify secret scanner catches a synthetic test secret in a safe fixture.
- Verify OIDC trust rejects unapproved repository/ref.
- Verify deployment uses immutable image identifiers.
- Verify production approval gate is enforced.
- Verify health checks and rollback behavior in staging.

## Evidence

Record command, environment, date, result, and relevant sanitized output. Never attach credentials or secret-bearing logs.

### Phase 1: sample API (2026-12-26)

Environment: Windows 11, Node 24.18.1, PostgreSQL 17 in Docker. Not cloud-tested.

| Check | Result |
|---|---|
| `npm run format:check`, `lint`, `typecheck`, `build` | Pass |
| `npm run test:unit` | 26 passed |
| `npm run test:integration` | 16 passed, including migrations on an empty database |
| `npm audit` | 0 known vulnerabilities on this date |
| Compiled server: readiness, create and list | Pass |
| Database stopped | `/health` 200, `/ready` 503, `/notes` 500 with no internal details; process kept running |
| Database restarted | Recovered without restarting the API |
| Invalid configuration | Exits with code 1, naming the variables but not their values |
| Shutdown handler | Exits cleanly with code 0 |

Not yet tested:

- A real `SIGTERM` signal. Windows cannot deliver one, so the handler was triggered from inside the process. Test it in the Linux container in Phase 2.
- Database TLS (`DB_SSL_MODE=verify-full`). The local database does not use TLS.
- Rolling back a migration, and behavior under load.
