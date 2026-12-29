# ADR-004: Implement and validate staging before production

- Status: Accepted (Terraform written, not deployed)
- Date: 2026-12-26

## Context

The project is intended as a learning and portfolio blueprint. Production infrastructure can incur costs and mistakes can affect real data or services.

## Decision

Implement staging first. Production deployment must use a protected GitHub Environment and explicit human approval.

## Consequences

- Most development and verification occurs in staging.
- Production configuration can be reviewed without automatically provisioning it.
- The README must clearly distinguish tested staging behavior from untested production assumptions.
