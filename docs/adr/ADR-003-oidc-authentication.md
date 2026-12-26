# ADR-003: Use GitHub OIDC for AWS deployment authentication

- Status: Accepted (not yet implemented)
- Date: 2026-12-26

## Context

CI/CD needs AWS access. Long-lived access keys stored in GitHub create unnecessary credential lifecycle and leakage risks.

## Decision

Use GitHub Actions OIDC federation to assume AWS IAM roles with short-lived credentials. Restrict trust to the exact repository and approved branch or GitHub Environment.

## Consequences

- No static AWS access keys are required in GitHub.
- Trust policy conditions must be exact and tested.
- IAM permissions still need least-privilege review.
- OIDC reduces credential risk but does not make a compromised workflow harmless.
