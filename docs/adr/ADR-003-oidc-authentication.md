# ADR-003: Use GitHub OIDC for AWS deployment authentication

- Status: Accepted (Terraform and workflow written, not cloud-tested)
- Date: 2026-12-26

## Context

CI/CD needs AWS access. Long-lived access keys stored in GitHub create unnecessary credential lifecycle and leakage risks.

## Decision

Use GitHub Actions OIDC federation to assume AWS IAM roles with short-lived credentials. Restrict trust to the exact repository and approved branch or GitHub Environment.

- **The identity provider is created once per AWS account**, in `terraform/bootstrap`. It grants nothing by itself.
- **Each environment has its own role**, created by `terraform/modules/github-oidc`. Staging's role cannot change production.
- **AWS compares three token values exactly**, without wildcards:

| Value | Required for staging |
|---|---|
| `aud` | `sts.amazonaws.com` |
| `sub` | `repo:sagne-dev@236485767/cloud-devsecops-blueprint@1512303107:environment:staging` |
| `ref` | `refs/heads/main` |

The numbers are permanent GitHub IDs. [Repositories created since July 2026 include them](https://github.blog/changelog/2026-04-23-immutable-subject-claims-for-github-actions-oidc-tokens/), so someone who later takes over the same name is not trusted. `sub` names the environment instead of the branch, so `ref` is checked separately.

## Consequences

- No static AWS access keys are required in GitHub.
- Trust policy conditions must be exact and tested.
- IAM permissions still need least-privilege review.
- OIDC reduces credential risk but does not make a compromised workflow harmless. Anyone who can change `main` and use the `staging` environment can deploy any code there. That includes a migration, which runs with the database owner's password.
- A repository moved to another owner gets a new `sub`, so its deployments stop until Terraform is updated.
