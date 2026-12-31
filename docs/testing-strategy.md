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

## Project site

- Unit tests for the lock animation: a ship never passes a closed gate.
- Content tests: links, ADR list, prices and commands match this repository.
- Visual check on phone, tablet and desktop sizes.

## Terraform

- `terraform fmt -check`.
- `terraform validate`.
- `terraform test` with a mocked provider. This checks our logic, not whether AWS accepts it.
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

### Phase 4a: Terraform foundation (2026-12-28)

Environment: Terraform 1.17.3, AWS provider 6.75.0 (mocked). No AWS account was used and nothing was applied.

| Check | Result |
|---|---|
| `scripts/check-terraform.sh`: format, validate, tests | Pass. 13 tests: 3 bootstrap, 5 networking, 5 security groups |
| Trivy configuration scan | Pass, with two documented exceptions |

The tests cover: no NAT resources when disabled, stable subnet ranges, no internet route for databases, database and application reachable only from the previous tier, and rejection of public HTTP.

Not yet tested:

- Whether AWS accepts the configuration. A mocked provider cannot show this.
- A plan against a real account, moving state into the bucket, locking, and state recovery.

### Phase 4b: database user, registry and database modules (2026-12-28)

Environment: PostgreSQL 17 in Docker; Terraform 1.17.3 with the AWS provider mocked. No AWS account was used and nothing was applied.

| Check | Result |
|---|---|
| Unit and integration tests | 32 and 25 passed |
| Limited user: can read and write notes; cannot drop, alter, truncate or create tables, read migration history, or create users | Pass |
| New tables and a changed password after running migrations again | Pass |
| Compose: API connected as `app_runtime`, created and listed notes | Pass |
| `scripts/verify-image.mjs` | Pass |
| Terraform module tests | Pass. 3 registry, 8 database |
| Same tests against deliberately insecure copies | Fail, as intended |
| Trivy configuration scan and Semgrep | Pass, with no new exceptions |

Not yet tested:

- Whether AWS accepts the configuration, and whether the migration step works as the RDS owner.
- TLS between the API and RDS. The image does not contain the RDS certificate bundle yet.
- Restoring a backup, and changing the application password on AWS.

### Phase 4c: load balancer, ECS and database encryption (2026-12-28)

Environment: Terraform 1.17.3 with the AWS provider mocked; Docker with PostgreSQL 17. No AWS account was used and nothing was applied.

| Check | Result |
|---|---|
| Terraform module tests | Pass. 4 load balancer, 4 compute |
| Same tests against deliberately insecure copies | Fail, as intended |
| Trivy configuration scan | Pass, with one new documented exception (AWS-0053) |
| Final image: Trivy scan and `scripts/verify-image.mjs` | Pass |
| Image connects to PostgreSQL over TLS with a trusted certificate | Pass |
| Same, but the server name does not match its certificate | Refused, as intended |
| Same, but the server is not signed by an Amazon RDS certificate | Refused, as intended |
| Unit and integration tests | 32 and 25 passed |

The TLS checks were done by hand with a temporary certificate authority. They are not part of CI.

Not yet tested:

- Anything on AWS, including startup, health checks, automatic rollback and logs.
- That Terraform leaves the version chosen by a deployment alone. A mocked provider cannot show this.
- A connection to a real RDS server.

### Phase 4d: staging and production environments (2026-12-29)

Environment: Terraform 1.17.3 with the AWS provider mocked. No AWS account was used and nothing was applied.

| Check | Result |
|---|---|
| `scripts/check-terraform.sh` on all ten configurations | Pass. 39 tests, of which 3 environment module, 1 staging and 3 production |
| Staging and production use different state files | Pass. A copied state key is rejected |
| Production without a certificate, or with a single task | Rejected, as intended |
| Trivy configuration scan | Pass, with one new documented exception (AWS-0054) |

Not yet tested:

- `terraform plan` against a real account. Phase 4 asks for a reviewed plan, so that exit criterion is still open.
- The steps in `terraform/environments/README.md`, including the migration command and destroying staging.

### Phase 5: GitHub access and staging deployment (2026-12-29)

Environment: Terraform 1.17.3 with the AWS provider mocked; Node 24. No AWS account was used, nothing was applied, and the deployment workflow has never run.

| Check | Result |
|---|---|
| `scripts/check-terraform.sh` on all eleven configurations | Pass. 44 tests, of which 4 deployment role and 4 bootstrap |
| Role without the branch condition, with a wildcard subject, with all ECS actions, or with access to every image registry | Tests fail, as intended |
| `node --test "scripts/*.test.mjs"` with an imitation of ECS | 8 passed: order of steps, failed migrations, rollback and timeouts |
| `scripts/deploy-ecs.mjs` in a Linux container with a stand-in `aws` command | Pass. Fails with the AWS message when access is denied |
| actionlint 1.7.12 on both workflows | Pass |
| Semgrep and Trivy configuration scan | Pass, with no new exceptions |

Not yet tested:

- Whether AWS accepts GitHub's token and refuses other repositories, branches and environments.
- Whether the role's permissions are sufficient. A missing one shows up only in a real deployment.
- The workflow itself, including pushing the image, and a real rollback.

### Phase 6: alarms, recovery and migrations (2026-12-29)

Environment: Terraform 1.17.3 with the AWS provider mocked; Docker with PostgreSQL 17; Node 24. No AWS account was used and nothing was applied.

| Check | Result |
|---|---|
| `scripts/check-terraform.sh` on all twelve configurations | Pass. 50 tests, of which 6 for the alarms |
| Alarms that notify nobody, ignore missing tasks, or use the wrong unit for disk space | Tests fail, as intended |
| Unit and integration tests | 45 and 26 passed |
| Migration that waits for a locked table | Stops after 5 seconds. Without the limit, the test times out |
| Local backup and restore (`docs/recovery.md`, "Practice locally") | Pass. Same number of notes and newest time |
| API on the restored copy, as the limited user | Pass. Creates and lists notes |
| Same API version after a new optional column was added | Pass |
| Same API version after a column was renamed | Requests for notes fail with 500, while `/ready` still returns 200 |
| Trivy configuration scan | Pass, with one new documented exception (AWS-0095) |
| Semgrep, Trivy image scan and `scripts/verify-image.mjs` | Pass |

The restore and the two schema changes were tested by hand. They are not part of CI.

Not yet tested:

- Whether alarms fire and emails arrive. The thresholds have not been compared with real traffic.
- Restoring an RDS backup, switching to it, and updating the Terraform state afterwards.
- Automatic and manual rollback in staging. This needs an AWS account.
- The commands and log searches in the runbook that use AWS, and the incident steps.

### Phase 8: documentation (2026-12-29)

Environment: Windows 11, PowerShell, Docker Desktop, Node 24. No AWS account was used. No application or Terraform code changed.

| Check | Result |
|---|---|
| README followed on a fresh clone outside OneDrive, including the Docker build | Pass. A note was created and listed |
| Database steps in `docs/demo.md` | Pass. Deleting the table is refused; without a database `/health` returns 200 and `/ready` 503 |
| All five Mermaid diagrams | Render without errors |
| Files named in the documentation | All exist |
| Prices in `docs/cost-management.md` | Compared with AWS's published prices. Not compared with a bill |
| Unit and integration tests | 45 and 26 passed |
| Deployment script tests | 8 passed |
| `scripts/check-terraform.sh` on all twelve configurations | Pass. 50 tests |
| Gitleaks, Semgrep, npm audit, both Trivy scans and `scripts/verify-image.mjs` | Pass |

Not yet tested:

- The AWS parts of `docs/setup.md` and `docs/teardown.md`.
- Following the guides on macOS or Linux.

### Phase 7: budget, policy rules and signed images (2026-12-29)

Phase 7 was done after Phase 8. Environment: Terraform 1.17.3 with the AWS provider mocked; Docker; GitHub Actions. No AWS account was used and nothing was applied.

| Check | Result |
|---|---|
| `scripts/check-terraform.sh` on all twelve configurations | Pass. 52 tests, of which 2 new for the budget |
| Policy rules on their good and bad examples | Pass. All four rules |
| Policy rules after weakening three of them | Tests fail, as intended |
| Policy rules on this repository | Pass, no findings |
| List of image contents (SBOM) | Created. 137 entries, of which 122 npm packages |
| Signing on GitHub, in [this CI run](https://github.com/sagne-dev/cloud-devsecops-blueprint/actions/runs/52492803708) | Pass. The signatures are [public](https://github.com/sagne-dev/cloud-devsecops-blueprint/attestations) |
| `scripts/verify-signature.sh` on the signed image, in the same run | Pass |
| The same script after changing the image file | Refused, as intended |
| actionlint, Gitleaks, Semgrep and the Trivy configuration scan | Pass |

Not yet tested:

- Whether AWS accepts the budget, and whether its emails arrive.
- The changed deployment workflow. Finding the CI run and downloading its image happen only there, and it has never run. The verification step uses the same script as CI.
- That a signature from another branch, commit or repository is refused.

### Production deployment workflow (2026-12-30)

Environment: Windows 11, Node 24, Docker. No AWS account was used, and neither deployment workflow has ever run.

| Check | Result |
|---|---|
| `node --test "scripts/*.test.mjs"` | 13 passed, of which 5 for the release check |
| Release check on this repository, with real data from GitHub's API | Refused: no approval step, and no staging deployment. Correct |
| Release check on a public project with a required reviewer, with its environment names translated | A deployed commit is allowed, an unknown one is refused |
| actionlint on all three workflows. It does not check the shared action | Pass |
| Semgrep, including the project rules | Pass, no findings |

Not yet tested:

- Both deployment workflows and the shared action on GitHub, including finding the CI run with `scripts/find-ci-run.sh`.
- Whether the workflow's own token may read everything that the release check needs.
- The approval itself, and everything that happens on AWS.

### Rule on `main` (2026-12-30)

Environment: GitHub, signed in as the repository owner. The rule has no exceptions. `docs/setup.md` lists its settings.

| Check | Result |
|---|---|
| Direct push to `main` | Refused: "Changes must be made through a pull request" |
| [Pull request with a deliberately failing test](https://github.com/sagne-dev/cloud-devsecops-blueprint/pull/2) | `CI passed` failed, and GitHub disabled the merge button. Closed without merging |

Not yet tested:

- Force pushes to `main` and deleting it. Both are turned off in the rule, but were not tried.

### Project site (2026-12-31)

Environment: Windows 11, Node 24. The page was checked in the Chromium browser inside the Claude desktop app.

| Check | Result |
|---|---|
| `npm run format:check`, `lint`, `typecheck`, `build` in `site/` | Pass |
| `npm test` in `site/` | 19 passed: 6 for the lock animation, 7 comparing the page's content with this repository, 6 for the photo previews |
| `npm audit` in `site/` | 0 vulnerabilities |
| actionlint on all workflows, Semgrep, Gitleaks | Pass, no findings |
| Built page: console, contrast of text on plain backgrounds, links within the page, image descriptions | No errors, all text meets WCAG AA, no broken links, none missing |
| Layout from 375 to 1920 pixels wide | No overlaps left |
| Keyboard, first nine stops | Skip link appears, focus is visible where checked |
| [First run of `publish-site.yml`](https://github.com/sagne-dev/cloud-devsecops-blueprint/actions/runs/53028887774) | Pass. The [live page](https://sagne-dev.github.io/cloud-devsecops-blueprint/) opens and its files load without errors |
| Speed of the live page, from one slow connection | The first photo took 4 to 30 seconds. Blurred previews were added because of this |

Not yet tested:

- The blurred previews on the live page. Locally they were checked by blocking the photos.
- Firefox, Safari, real phones and screen readers.
- The page with reduced motion turned on. The code handles it, but nobody has looked at it.
- Contrast of text on photos was judged by eye.
