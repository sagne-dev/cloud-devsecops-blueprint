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

- Database TLS (`DB_SSL_MODE=verify-full`). The local database does not use TLS.
- Rolling back a migration, and behavior under load.

### Phase 2: container image (2026-12-26)

Environment: Docker 29.10.2 on Windows 11, `linux/amd64` image, Node 24.24.0 in the container. Not cloud-tested.

| Check | Result |
|---|---|
| Image build | Pass. 253 MB on disk, about 61 MB compressed |
| `scripts/verify-image.mjs`: non-root, production files only, refuses to start without settings, healthy, stops cleanly on `SIGTERM` | Pass |
| Same script against a deliberately bad image | All four checks fail, as intended |
| Compose with a read-only filesystem and no capabilities: migrate, then create and list notes in PostgreSQL | Pass |
| Unit and integration tests | 29 and 16 passed |

Not yet tested:

- Vulnerability scan of the image (Phase 3).
- ARM builds, and the image running on ECS.

### Phase 3: CI security gates (2026-12-26 to 2026-12-28)

On GitHub, all six checks and `CI passed` succeeded for the [pull request](https://github.com/sagne-dev/cloud-devsecops-blueprint/actions/runs/52002893026) and again for the [merge to `main`](https://github.com/sagne-dev/cloud-devsecops-blueprint/actions/runs/52003342126).

Each scanner was also run locally with bad input, to confirm that it fails:

| Gate | This repository | Deliberately bad input |
|---|---|---|
| Gitleaks 8.30.1 | Pass | Fake token found, even after the file was deleted |
| Semgrep 1.190.0 | Pass, 0 findings | Unsafe `eval` and HTML output found |
| `npm audit` | Pass | Outdated `lodash` rejected |
| Trivy 0.77.0 | Pass, with no fixable high or critical findings | Outdated Alpine image rejected |
| actionlint 1.7.12 | Pass (run locally, not part of CI) | Not tested |

Not yet tested:

- A failing pull request on GitHub, and a branch rule that blocks it.
- Dependabot opening an update pull request. Its first checks ran, but proposed nothing.
