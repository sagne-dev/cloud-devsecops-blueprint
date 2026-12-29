# ADR-008: Run pinned scanners as blocking CI gates

- Status: Accepted
- Date: 2026-12-26

## Context

Pull requests need automatic quality and security checks that cost nothing, need no credentials and give the same results locally.

## Decision

- **GitHub Actions on standard runners**, which are free for this public repository.
- **Read-only token, no secrets and no AWS access** for pull requests, because pull requests can contain untrusted code. It uses `pull_request`, never `pull_request_target`.
- **Scanners run from `security/compose.yaml`**, pinned by digest. The same commands work on a developer's machine.
- **Few third-party actions**, all pinned to full commit SHAs. CI uses `checkout` and `setup-node` from GitHub, and `setup-terraform` from HashiCorp. To hand over and sign the image, it adds `upload-artifact`, `download-artifact` and `attest` from GitHub. The staging deployment adds `configure-aws-credentials` from AWS.
- **One final job, `CI passed`**, summarizes the results. Branch protection only needs to require that job.
- **Dependabot** proposes updates for npm packages, actions, base images and scanners.

| Gate | Tool | Blocks on |
|---|---|---|
| Secrets | Gitleaks | Any finding in the Git history |
| Static analysis and project rules (ADR-013) | Semgrep | Any finding |
| Dependencies | `npm audit` | High or critical |
| Final image | Trivy | High or critical with a fix available |

## Consequences

- Semgrep rules and vulnerability databases are downloaded at run time, so an unchanged commit can start failing when a new issue is published. That is intended.
- Vulnerabilities without a fix do not block, so they must be reviewed separately.
- npm and image vulnerabilities below high severity are not reported as failures.
