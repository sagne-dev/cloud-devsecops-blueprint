# ADR-002: Use isolated remote Terraform state

- Status: Accepted (not yet implemented)
- Date: 2026-12-26

## Context

Team and CI use require a shared, protected source of truth for infrastructure state. Local state is unsuitable for collaborative deployments.

## Decision

Use an encrypted, versioned S3 state bucket with restrictive access and a supported locking mechanism for the selected Terraform version. Bootstrap this backend separately and document recovery.

## Consequences

- State access must be tightly controlled.
- State may contain sensitive values even when outputs are marked sensitive.
- Staging and production must use isolated state keys or workspaces with clear access boundaries.
- Backend bootstrap must happen before normal environment initialization.
