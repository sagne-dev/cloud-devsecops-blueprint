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
| Compromised API or SQL injection | Parameterized SQL, limited database user (ADR-009) |
| Public database exposure | Private subnets, restrictive security groups, no public IP |
| Unauthorized deployment | Protected branches and GitHub Environments |
| Sensitive logs | Redaction, structured logging, restricted log access |
| Terraform state disclosure | Encrypted remote state, versioning, strict access |
| Supply-chain compromise | Pin actions, review updates, signed image origin and contents list (ADR-013) |

## OIDC trust requirements

- Trust only the expected GitHub OIDC issuer and audience.
- Restrict the subject claim to the exact organization/repository and approved branch or GitHub Environment.
- Do not use broad wildcard trust for all repositories or branches.
- Separate staging and production roles where practical.
- Grant only the API actions needed by the deployment.
- Keep the GitHub workflow permissions minimal; request `id-token: write` only in the jobs that deploy or sign.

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
- The API can run as a database user that cannot change the schema or manage users. Compose uses it; `npm run dev` does not.
- Request headers, bodies and query strings are not logged. Database error details are dropped because they can contain row data.

### Known gaps

- The API has **no authentication or rate limiting**. Anyone who can reach it can create notes, so do not expose it publicly.
- Log redaction matches known field names only. It does not detect secrets inside free text.
- The local database passwords in `compose.yaml` are intentionally public and work only on `127.0.0.1`.

## Container controls

- Multi-stage build.
- Non-root runtime.
- Minimal supported base image.
- No secrets in image layers or build arguments.
- `.dockerignore` excludes `.env`, `.git`, local artifacts, and credentials.
- Scan the final image, not only the build stage.
- The runtime image has no shell or package manager, and base images are pinned by digest (ADR-007).
- Local containers run with a read-only filesystem, no Linux capabilities and no privilege escalation. The ECS task definitions set the same, except for blocking privilege escalation, which Fargate does not offer.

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

`.github/workflows/ci.yml` runs on every pull request with a read-only token and no secrets. After a merge to `main`, one more job signs the image. `publish-site.yml` publishes the project site; only its last job can write, and only to GitHub Pages (ADR-015). ADR-008 lists the blocking thresholds.

| Scanner | What it does not cover |
|---|---|
| Gitleaks | Secrets that match no known pattern, or that were never committed |
| Semgrep | Business logic flaws, missing authentication, and anything without a rule. Project rules are in `security/policies` |
| `npm audit` | Malicious packages and vulnerabilities not yet published |
| Trivy | Unpublished vulnerabilities. Those without a fix are not reported. Configuration checks report high and critical issues only |

### Exceptions

Prefer fixing a finding. If one must be accepted, suppress only that finding, never a whole rule or scanner, and record it here in the same pull request:

| Finding | Tool | Reason | Owner | Review by |
|---|---|---|---|---|
| AWS-0132: state bucket uses S3-managed keys, not a customer-managed KMS key | Trivy | State is still encrypted. A customer-managed key has a monthly charge, and the budget is zero (ADR-006) | sagne-dev | 2027-06-30 |
| AWS-0104: application may connect to any address on port 443 | Trivy | ECR, Secrets Manager and CloudWatch have no fixed addresses. Private endpoints are billed hourly. A compromised container could send data out over HTTPS | sagne-dev | 2027-06-30 |
| AWS-0053: load balancer is public | Trivy | It is the only entrance to the API. Its security group limits who can connect | sagne-dev | 2027-06-30 |
| AWS-0054: load balancer may use HTTP | Trivy | Staging has no domain, so it cannot get a certificate. HTTP is limited to ranges of /24 or narrower, with synthetic data (ADR-006). Production refuses to run without a certificate; the scanner cannot see that | sagne-dev | 2027-06-30 |
| AWS-0095: alarm notifications are not encrypted with a KMS key | Trivy | CloudWatch can only publish to an encrypted topic with a customer-managed key, which has a monthly charge. Messages contain resource names and metric values, no user data (ADR-012) | sagne-dev | 2027-06-30 |

All are suppressed in the Terraform code next to the resource. The suppression expires on the review date, and CI then fails until someone decides again.

### If Gitleaks finds a secret

Treat it as exposed and rotate it first. Deleting it in a later commit is not enough, because it stays in the Git history.

### Known findings without a fix

These do not block CI. Check whether a fix has been released when updating the base image.

| Finding | Package | Severity | Found | Status |
|---|---|---|---|---|
| CVE-2026-146838 | `libc6` in the distroless base image | High | 2026-12-26 | No Debian fix available. Exposure in this application has not been analyzed |

The same scan reported 29 medium and 12 low findings in base image packages, and none in the npm packages.

### Implemented in Terraform (not cloud-tested)

- State bucket: encrypted, versioned, no public access, HTTPS only, protected from deletion.
- Security groups allow one path: allowed clients → load balancer → application → database. The database has no outbound rules.
- Unencrypted HTTP is rejected for ranges wider than /24, so staging cannot be opened to the internet by mistake.
- Database subnets have no internet route, and the default security group has no rules.
- RDS: private, encrypted, TLS required, backups cannot be turned off. No database password is stored in the Terraform state.
- ECR: image tags cannot be overwritten, and images are scanned when pushed.
- Staging and production have separate state files, networks, registries, roles and secrets.
- ECS: only the migration task can read the database owner's password, and the application has no AWS credentials. Images must use a commit SHA or digest.
- GitHub deploys with short-lived credentials. Each environment's role trusts one repository, GitHub Environment and branch, and can change only that environment's images, task definitions and API service (ADR-003).
- Only the deployment job can get AWS access. Pull requests and image builds cannot. The signing job also receives GitHub tokens, but they do not name the `staging` environment, so the role refuses them.
- Production deployments stop unless a required reviewer is configured and the commit succeeded in staging (ADR-014).
- Deployments accept only an unchanged image that CI built and signed from the same commit on `main` (ADR-013).
- `main` changes only through pull requests that pass `CI passed`. Direct pushes, force pushes and deletion are refused, also for the owner.
- **Gap:** A deployment role can run any code from `main` as a migration, which has the database owner's password. The rule on `main` needs no second reviewer, and a pull request can change the checks themselves. Someone who takes over the owner's account can therefore still reach the database.
- **Gap:** ECS does not check signatures. Anyone with push access to the registry could still add an image and run it.
- Database connections verify the server against Amazon's RDS certificates, which are part of the image.
- **Gap:** Staging and production would share one AWS account and one state bucket. Separate accounts isolate them better.
- **Gap:** Load balancer access logs and Container Insights are off, because of their cost.
- **Gap:** ECS passes secrets as environment variables. Anyone who can run code in the container can read them.
- **Gap:** ECR, RDS and Secrets Manager use AWS-managed keys. They are free, but key access cannot be restricted separately.
- **Gap:** PostgreSQL logs are not sent to CloudWatch, because ingestion is billed.
- **Gap:** The application's database password is not rotated automatically.
- Alarms report outages, errors and low capacity by email. **Gap:** nothing alerts on suspicious activity, such as unusual sign-ins to AWS.
- **Gap:** VPC Flow Logs are not enabled, because of their cost. Network connections would leave no record during an investigation.

## Security verification

Document tool versions, scan date, results, severity thresholds, exceptions, and remediation. A clean scanner result is not a security audit and does not guarantee absence of vulnerabilities.

## Incident response

If a credential is exposed:
1. Revoke or rotate it immediately using the provider's supported process.
2. Review audit logs for suspicious use.
3. Remove the exposed value from active configuration and history where appropriate.
4. Identify the cause and add a preventive control.
5. Record the incident without copying the secret into the report.
