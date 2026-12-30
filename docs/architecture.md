# System Architecture

## 1. Purpose

Provide a reusable, documented path for deploying a containerized TypeScript API to AWS with repeatable infrastructure, secure CI/CD, and basic observability.

This is a reference blueprint, not a claim that every deployment is automatically production-ready.

## 2. Main components

| Component | Responsibility |
|---|---|
| Sample API | Demonstrates a deployable service and health endpoints |
| Docker | Packages runtime and application dependencies |
| GitHub Actions | Runs quality/security checks and controlled deployments |
| Terraform | Declares and provisions infrastructure |
| AWS IAM + OIDC | Grants GitHub Actions temporary, scoped AWS credentials |
| ECR | Stores immutable application images |
| ECS Fargate | Runs the application containers |
| ALB | Routes inbound HTTP(S) traffic and performs health checks |
| RDS PostgreSQL | Managed relational database |
| Secrets Manager | Stores runtime secrets |
| CloudWatch | Centralized logs, metrics, and alarms |
| Cloudflare | Optional DNS and edge protection. Not implemented: no domain is available |

## 3. Request flow

1. A user resolves the application hostname through DNS.
2. Cloudflare could proxy the request. This is not implemented.
3. The Application Load Balancer accepts HTTPS traffic. Staging has no domain, so it uses HTTP from listed addresses only.
4. The ALB forwards requests to healthy ECS tasks.
5. The API validates input and executes business logic.
6. The API accesses PostgreSQL through private networking.
7. ECS injects runtime secrets when a task starts, using the task **execution** role. The application does not call Secrets Manager itself, so it has no task role.
8. Application logs and metrics are sent to CloudWatch.

## 4. Delivery flow

### Pull request

1. Checkout source.
2. Install locked dependencies.
3. Run formatting/lint, type checks, and tests.
4. Scan for secrets.
5. Run SAST and dependency checks.
6. Build the Docker image.
7. Scan the image.
8. Publish test results and fail on policy violations.

A pull request must not deploy to production.

### Staging deployment

Written, not cloud-tested. ADR-011 explains the choices.

1. Someone starts the **Deploy staging** workflow on `main`.
2. The workflow checks that CI passed for that commit.
3. The image comes from that CI run. The workflow verifies its signature (ADR-013).
4. The job gets a GitHub OIDC token. AWS checks its repository, environment and branch, then grants the restricted role (ADR-003).
5. The image is pushed to ECR, tagged with the commit SHA.
6. The migration task runs with the new image. If it fails, the API is not changed.
7. The ECS service is updated. The workflow succeeds only if the new version is running, and fails if ECS rolled back.
8. Someone checks `/ready` from an allowed address.

### Production deployment

Written, not cloud-tested. ADR-014 explains the choices.

1. Someone starts the **Deploy production** workflow on `main`.
2. The workflow stops unless CI passed, the same commit was deployed to staging, and an approval step is set up.
3. It waits until a reviewer approves.
4. It continues like staging from step 3, with production's own role, registry and cluster.

## 5. Network design

- One VPC across at least two Availability Zones for a resilient deployment target.
- Public subnets host the internet-facing ALB.
- Private application subnets host ECS tasks in production. Staging uses public subnets with restricted security groups to avoid NAT Gateway cost (ADR-006).
- Private database subnets host RDS.
- Security groups allow only required traffic:
  - Internet/Cloudflare to ALB on HTTPS. Without a domain, staging uses HTTP from an allowed IP range only.
  - ALB to ECS on the application port.
  - ECS to RDS on PostgreSQL port.
- RDS must not have a public IP.
- NAT Gateway cost must be evaluated. For a learning environment, compare NAT Gateway, VPC endpoints, and a simplified non-production design before choosing. Document the security and cost trade-offs.

## 6. Terraform design

Use reusable modules under `terraform/modules/` and separate environment roots under `terraform/environments/`.

`modules/environment` connects the other modules. Staging and production both use it and pass only their own settings, so they cannot drift apart by accident. Each has its own state file, network range and registry. `terraform/environments/README.md` compares them.

Each module should expose only necessary inputs and outputs. Apply consistent tags and validations. Avoid hidden dependencies and broad IAM policies.

### Network layout

Each zone gets three subnets. Offsets are fixed, so adding a zone never renumbers the others. Example for `10.0.0.0/16`:

| Tier | Zone 1 | Zone 2 | Internet route |
|---|---|---|---|
| Public | `10.0.0.0/20` | `10.0.16.0/20` | In and out |
| Application | `10.0.64.0/20` | `10.0.80.0/20` | Outbound only, through NAT; none if NAT is off |
| Database | `10.0.128.0/20` | `10.0.144.0/20` | None |

Outbound options for private application subnets:

| Option | Cost | Security |
|---|---|---|
| NAT Gateway | Hourly charge plus data, per zone | Tasks stay private, but can reach any HTTPS address |
| Interface VPC endpoints | Hourly charge per service and zone | Tasks can reach only the chosen AWS services |
| Public subnet with public IP (staging) | No gateway. Public IPv4 addresses are billed | Relies on security groups alone |

A free S3 gateway endpoint is always created, because ECR stores image layers in S3.

### Database and registry

| Setting | Value |
|---|---|
| PostgreSQL | Version 17, private subnets, no public address, TLS required, storage encrypted |
| Credentials | Owner for migrations, limited user for the API (ADR-009) |
| Backups | 7 to 35 days. Disposable environments may use 1 day |
| Images | Tags cannot be reused. The newest 10 images are kept for rollback |

Both modules have a `disposable` setting. `true` lets Terraform delete everything at once, for short-lived staging. `false` turns on deletion protection and takes a final snapshot.

### Load balancer and compute

| Setting | Value |
|---|---|
| Listener | HTTPS (TLS 1.2 or newer) with a certificate, otherwise HTTP on port 80 for restricted staging |
| Tasks | Fargate, 0.25 CPU and 512 MB by default, Linux x86-64 |
| Deployments | New tasks start first; automatic rollback when they fail (ADR-010) |
| Container | Non-root, read-only filesystem, no Linux capabilities, no AWS credentials |
| Logs | One CloudWatch group per environment, with separate `api` and `migrate` streams |
| Alarms | Eight alarms on free AWS metrics, sent by email (ADR-012) |

With HTTPS, port 80 is closed instead of redirecting. Traffic between the load balancer and the tasks is unencrypted HTTP inside the VPC.

State:
- Use a dedicated bootstrap step for the remote state bucket and locking mechanism.
- Enable encryption, versioning, and restrictive access on the state bucket.
- Use a supported state locking approach for the selected Terraform version.
- Keep staging and production state isolated.
- Never commit state, plan files, or credentials.
- Document recovery and state access procedures.

## 7. Reliability and deployment strategy

- Configure ALB and ECS health checks against `/health`. Use `/ready` to verify deployments, not to restart containers (ADR-005).
- The ECS circuit breaker rolls back failed deployments (ADR-010).
- Use immutable image tags (commit SHA or digest), not `latest`.
- Set minimum healthy task capacity appropriate to the chosen deployment strategy.
- Database migrations must work with the previous API version (`docs/database-migrations.md`).
- Document that a deployment rollback does not automatically reverse a database schema migration.
- Test rollback in staging before describing it as supported.

## 8. Application design

```mermaid
flowchart LR
  REQ[Request] --> MW[Middleware: request ID, logging, headers]
  MW --> R[Routes] --> C[Controllers: validate input] --> S[Services: business rules]
  S --> REPO[Repositories: SQL] --> DB[(PostgreSQL)]
```

- `app.ts` builds the Express app; `server.ts` connects real dependencies and handles startup and shutdown.
- Dependencies are passed in explicitly. There is no global state.
- All errors go through one handler and return `{ "error": { code, message, details, requestId } }`.
- Migrations run as a separate step before deployment, using `dist/database/migrate.js`. The step also prepares the limited database user that the API runs as (ADR-009).

## 9. Diagrams

These show what the code describes. Nothing has been deployed to AWS.

### Production network

Staging differs in one way: its tasks run in the public subnets with public addresses, without NAT Gateways (ADR-006).

```mermaid
flowchart TB
  U[Users] -->|HTTPS 443| ALB
  subgraph VPC[VPC across two zones]
    subgraph PUB[Public subnets]
      ALB[Application Load Balancer]
      NAT[NAT Gateways]
    end
    subgraph APP[Private application subnets]
      ECS[ECS Fargate tasks]
    end
    subgraph DATA[Database subnets, no internet route]
      RDS[(RDS PostgreSQL and standby)]
    end
  end
  ALB -->|HTTP 3000| ECS
  ECS -->|TLS 5432| RDS
  ECS -->|HTTPS 443| NAT
  NAT --> AWS[ECR, Secrets Manager, CloudWatch]
```

### Staging deployment

```mermaid
sequenceDiagram
  actor Dev as Developer
  participant GH as GitHub Actions
  participant AWS as AWS IAM
  participant ECR
  participant ECS
  Dev->>GH: Start "Deploy staging" on main
  GH->>GH: Check that CI passed, get its image and verify the signature
  Note over GH: No AWS access until here
  GH->>AWS: Signed GitHub token
  AWS-->>GH: Credentials that expire
  GH->>ECR: Push image, tagged with the commit
  GH->>ECS: Run migrations
  GH->>ECS: Start the new version
  alt New version is healthy
    ECS-->>GH: Success
  else New version fails
    ECS->>ECS: Return to the previous version
    ECS-->>GH: Failure
  end
```

### Who can read which secret

```mermaid
flowchart LR
  OWNER[Database owner's password] --> MIG[Migration task]
  APPS[API user's password] --> MIG
  APPS --> API[API task]
  MIG -->|creates tables and the API user| DB[(PostgreSQL)]
  API -->|reads and writes rows only| DB
```
