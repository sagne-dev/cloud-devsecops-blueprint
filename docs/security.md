# Security Design and Threat Model

## Security objectives

Protect cloud credentials, application secrets, user data, deployment permissions, and the integrity of built artifacts.

## Threats and controls

| Threat | Primary controls |
|---|---|
| Leaked cloud keys | OIDC federation, short-lived credentials, no static keys |
| Overprivileged CI | Least-privilege workflow permissions and IAM policies |
| Malicious dependency | Lockfiles, dependency scanning, review and updates |
| Vulnerable container | Minimal image, non-root user, Trivy scan |
| Secret committed to Git | Gitleaks, secret rotation procedure |
| Public database exposure | Private subnets, restrictive security groups, no public IP |
| Unauthorized deployment | Protected branches and GitHub Environments |
| Sensitive logs | Redaction, structured logging, restricted log access |
| Terraform state disclosure | Encrypted remote state, versioning, strict access |
| Supply-chain compromise | Pin actions, review updates, provenance/SBOM as advanced controls |

## OIDC trust requirements

- Trust only the expected GitHub OIDC issuer and audience.
- Restrict the subject claim to the exact organization/repository and approved branch or GitHub Environment.
- Do not use broad wildcard trust for all repositories or branches.
- Separate staging and production roles where practical.
- Grant only the API actions needed by the deployment.
- Keep the GitHub workflow permissions minimal; request `id-token: write` only in the deployment job.

## Application controls

- Validate input at system boundaries.
- Use parameterized database queries.
- Apply secure HTTP headers and appropriate CORS policy.
- Implement rate limiting where appropriate.
- Avoid leaking stack traces or secrets to clients.
- Keep dependencies updated.
- Use TLS for external and supported internal connections.
- Encrypt data at rest where supported.

### Implemented in the sample API

- Strict validation of configuration and requests; unknown body fields are rejected.
- Parameterized SQL, a 64 KB body limit, and database query timeouts.
- `helmet` headers. No CORS headers are sent, so browsers block cross-origin reads.
- Database TLS with full verification by default. Only an explicit `DB_SSL_MODE=disable` turns it off.
- Request headers, bodies and query strings are not logged. Database error details are dropped because they can contain row data.

### Known gaps

- The API has **no authentication or rate limiting**. Anyone who can reach it can create notes, so do not expose it publicly.
- Log redaction matches known field names only. It does not detect secrets inside free text.
- The local database password in `compose.yaml` is intentionally public and works only on `127.0.0.1`.

## Container controls

- Multi-stage build.
- Non-root runtime.
- Minimal supported base image.
- No secrets in image layers or build arguments.
- `.dockerignore` excludes `.env`, `.git`, local artifacts, and credentials.
- Scan the final image, not only the build stage.
- The runtime image has no shell or package manager, and base images are pinned by digest (ADR-007).
- Local containers run with a read-only filesystem, no Linux capabilities and no privilege escalation. Phase 4 must set the equivalents in ECS.

These controls reduce the impact of a compromise. They do not make the application or its dependencies free of vulnerabilities.

## Terraform controls

- Protect remote state as sensitive data.
- Do not commit `.tfstate`, `.tfplan`, or provider credentials.
- Review plans before apply.
- Use narrow IAM policies.
- Avoid public database ingress.
- Enable backups and encryption.
- Tag resources for ownership, environment, and cost allocation.

## CI security gates

`.github/workflows/ci.yml` runs on every pull request with a read-only token and no secrets. ADR-008 lists the blocking thresholds.

| Scanner | What it does not cover |
|---|---|
| Gitleaks | Secrets that match no known pattern, or that were never committed |
| Semgrep | Business logic flaws, missing authentication, and anything without a rule |
| `npm audit` | Malicious packages and vulnerabilities not yet published |
| Trivy | Unpublished vulnerabilities. Those without a fix are not reported |

### Exceptions

Prefer fixing a finding. If one must be accepted, suppress only that finding, never a whole rule or scanner, and record it here in the same pull request:

| Finding | Tool | Reason | Owner | Review by |
|---|---|---|---|---|
| None | | | | |

### If Gitleaks finds a secret

Treat it as exposed and rotate it first. Deleting it in a later commit is not enough, because it stays in the Git history.

### Known findings without a fix

These do not block CI. Check whether a fix has been released when updating the base image.

| Finding | Package | Severity | Found | Status |
|---|---|---|---|---|
| CVE-2026-146838 | `libc6` in the distroless base image | High | 2026-12-26 | No Debian fix available. Exposure in this application has not been analyzed |

The same scan reported 29 medium and 12 low findings in base image packages, and none in the npm packages.

## Security verification

Document tool versions, scan date, results, severity thresholds, exceptions, and remediation. A clean scanner result is not a security audit and does not guarantee absence of vulnerabilities.

## Incident response

If a credential is exposed:
1. Revoke or rotate it immediately using the provider's supported process.
2. Review audit logs for suspicious use.
3. Remove the exposed value from active configuration and history where appropriate.
4. Identify the cause and add a preventive control.
5. Record the incident without copying the secret into the report.
