# ADR-006: Design staging for a zero-dollar budget

- Status: Accepted (Terraform written, not cloud-tested)
- Date: 2026-12-26

## Context

The project has no budget. NAT Gateways, load balancers, RDS and Fargate all bill while idle. No domain is available, so AWS cannot issue a public TLS certificate for the load balancer.

## Decision

- Phases 1–3 and the Terraform code are built and checked without an AWS account.
- Cloud testing uses the AWS free plan, if the account qualifies. Open the account only when the Terraform code is ready, because its time limit starts at sign-up.
- Staging is short-lived: deploy, verify, save sanitized evidence, destroy.
- Staging has **no NAT Gateway**. ECS tasks run in public subnets with public IPs, and their security group accepts traffic only from the load balancer. RDS stays private.
- Without a domain, staging uses **HTTP restricted to an allowed IP range**, with synthetic data only.
- Production keeps private application subnets and HTTPS. It is written and validated, but not deployed.

## Consequences

- Staging tasks are less isolated than in production: a security group mistake could expose them.
- Staging traffic is unencrypted between the client and the load balancer.
- GitHub-hosted runners cannot reach the restricted endpoint. Deployment checks must use the ECS and load balancer APIs, plus a manual `/ready` request from an allowed address.
- Staging does not prove that production networking works. The documentation must say so.
- Before any apply, confirm that the free plan allows every service used, and prepare a dated cost estimate.
