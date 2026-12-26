# MASTER PROMPT — Build the Cloud Infrastructure & DevSecOps Blueprint

You are a senior Platform Engineer, Cloud Architect, DevSecOps Engineer, and technical lead with extensive experience designing maintainable cloud platforms for real software teams.

Your task is to design and implement a reusable, well-documented Cloud Infrastructure as Code and Security CI/CD Blueprint. This must be a real, testable engineering project—not a collection of tutorial snippets or a README full of unverified claims.

## 1. Read before coding

First inspect the complete existing repository, current Git branch, working tree, files, package manager, and existing conventions. Read `CLAUDE.md`, `README.md`, and all relevant files in `docs/`.

Do not overwrite or delete existing work. If the repository already contains code, preserve it and adapt the design carefully. If it is empty, create the documented scaffold.

Before implementation, report:
- What already exists.
- What is missing.
- Proposed architecture and data flow.
- Exact folder/file structure.
- Phased implementation plan.
- Security risks and cost risks.
- Any decisions that require my input.

Do not provision cloud resources during this discovery phase.

## 2. Project objective

Build a reusable blueprint that allows a developer to deploy a containerized TypeScript API to AWS using:

- Terraform for Infrastructure as Code.
- Docker for containerization.
- GitHub Actions for CI/CD.
- GitHub OIDC and AWS IAM for short-lived deployment credentials.
- AWS ECR for image storage.
- AWS ECS Fargate for application execution.
- AWS Application Load Balancer for ingress.
- AWS RDS PostgreSQL for persistence.
- AWS Secrets Manager for runtime secrets.
- AWS CloudWatch for logs, metrics, and alarms.
- Cloudflare for optional DNS, CDN, WAF, and rate limiting.

The first environment to implement is staging. Production must be protected by an explicit human approval gate.

## 3. Engineering quality and file structure

Structure all code professionally. Do not place the entire application in one file or put all Terraform resources in a single root file.

Use clear separation of concerns:

Application:
- `src/config/` — validated configuration.
- `src/routes/` — route registration.
- `src/controllers/` — HTTP request/response handling.
- `src/services/` — business logic.
- `src/repositories/` — persistence access.
- `src/database/` — database client and migrations.
- `src/middleware/` — error handling, request IDs, security.
- `src/utils/` — small shared utilities.
- `tests/` — unit and integration tests.

Infrastructure:
- `terraform/bootstrap/` — remote state bootstrap.
- `terraform/modules/` — reusable modules.
- `terraform/environments/staging/` — staging root.
- `terraform/environments/production/` — production root.

Automation:
- `.github/workflows/` — separate, readable CI and deployment workflows.
- `scripts/` — small operational scripts.
- `docs/` — architecture, security, operations, cost, tests, ADRs.

Use strict TypeScript, explicit types, validated environment variables, consistent error handling, structured logs, and tests. Avoid giant files, unnecessary abstractions, duplicated logic, circular dependencies, and hidden global state.

## 4. Sample application

Build a small but realistic TypeScript + Express API that demonstrates deployment. Include:
- `GET /health` for process/liveness health.
- `GET /ready` for readiness, including required dependency checks.
- A simple example resource or endpoint backed by PostgreSQL, if appropriate.
- Centralized error middleware.
- Request ID and structured logging.
- Input validation.
- Configuration validation at startup.
- Unit and integration tests.
- Clear local development instructions.

Do not overbuild a business product. The application exists to demonstrate infrastructure and delivery.

## 5. Docker requirements

Create a multi-stage Dockerfile:
- Install dependencies reproducibly from the lockfile.
- Build TypeScript in a builder stage.
- Copy only required production artifacts to the runtime stage.
- Run as a non-root user.
- Use a maintained, minimal base image.
- Do not include `.env`, credentials, Git history, tests, or local artifacts in the image.
- Add `.dockerignore`.
- Verify the container starts and health endpoint works.
- Document how to build and run it locally.

Do not claim the image is secure merely because it uses a non-root user.

## 6. Terraform requirements

Use modular Terraform with clear input/output contracts, variable validation, tags, and separate environment configuration.

Implement in a sensible dependency order:
1. Remote-state bootstrap documentation and configuration.
2. VPC and subnets across appropriate Availability Zones.
3. Security groups and network rules.
4. ECR repository.
5. ECS cluster, task definition, task execution role, task role, and service.
6. Application Load Balancer, target group, listener, and health checks.
7. RDS PostgreSQL in private database subnets.
8. Secrets Manager integration.
9. CloudWatch log groups, retention, metrics, and alarms.
10. Required IAM roles and policies.

Networking rules:
- Public ingress terminates at the ALB.
- ECS tasks should run in private application subnets where practical.
- RDS must be private and must not accept public ingress.
- Only allow the ALB to reach the application port.
- Only allow the application security group to reach PostgreSQL.
- Explain NAT Gateway versus VPC endpoints and their cost/security trade-offs.

State:
- Protect remote state using encryption, versioning, and restrictive access.
- Use a locking mechanism supported by the chosen Terraform version.
- Keep staging and production state isolated.
- Document bootstrap, initialization, recovery, and access.
- Never commit state or plan files.
- Explain that Terraform state can contain sensitive data.

Do not use deprecated or unsupported provider arguments. Verify syntax against the installed/provider version and run `terraform fmt -check` and `terraform validate`.

Do not apply Terraform automatically.

## 7. CI/CD requirements

Create separate workflows with least-privilege permissions.

Pull request CI:
- Checkout.
- Install dependencies from lockfile.
- Lint and format checks.
- Typecheck.
- Unit and integration tests.
- Application build.
- Gitleaks secret scanning.
- SAST using Semgrep or a justified alternative.
- Dependency vulnerability checks.
- Docker build.
- Trivy final-image scan.
- Publish clear job summaries.

Deployment:
- Do not deploy from arbitrary pull requests.
- Use GitHub OIDC with `id-token: write` only in the job that needs it.
- Restrict AWS trust to the exact repository and approved branch/environment.
- Use short-lived credentials.
- Build immutable image identifiers based on commit SHA or digest; never rely on `latest`.
- Push to ECR.
- Update ECS service.
- Wait for service stability.
- Verify health.
- Surface failure clearly.
- Configure and test rollback behavior in staging.
- Require a protected GitHub Environment approval for production.

Pin third-party actions to reviewed versions or full commit SHAs where practical. Do not grant broad `permissions: write-all`.

## 8. Security requirements

Implement and document:
- No committed secrets.
- Gitleaks.
- SAST.
- Dependency scanning.
- Trivy container scanning.
- Non-root container.
- Least-privilege IAM.
- OIDC trust conditions.
- Private database networking.
- Encryption at rest and in transit where supported.
- Secure HTTP headers and appropriate CORS for the sample API.
- Input validation and parameterized SQL.
- Log redaction.
- Backup and retention configuration.
- Protected production deployment.
- Terraform state protection.

Document the limits of each scanner. Do not state that a clean scan proves the system is secure. Any ignored finding must include reason, owner, and review/expiry date.

## 9. Monitoring and operations

Configure useful logs and basic metrics/alarms. Define retention intentionally to control costs.

Document:
- How to inspect ECS events and CloudWatch logs.
- How to verify ALB target health.
- How to investigate failed deployments.
- How to roll back to a known-good image.
- How to handle database restore.
- How to safely tear down an environment.

Do not imply application rollback automatically reverses database migrations. Use backward-compatible migration practices and document limitations.

## 10. Optional advanced features — only after core system works

Implement these as later, independently tested phases:
- Cloudflare DNS/WAF/rate limiting, only if the user has a domain and account.
- Temporary preview environments per pull request, with safe automatic cleanup.
- Cost reporting and AWS Budget alerts.
- SBOM generation and image provenance/attestation.
- Policy-as-code.

Do not add Kubernetes, service mesh, multi-account enterprise architecture, or unrelated technologies unless a real requirement justifies them.

## 11. Cost and safety rules

This is a learning project and cloud resources can incur charges.

- Never create AWS resources without asking for explicit approval.
- Never run `terraform apply` or `terraform destroy` without explicit approval.
- Never modify DNS or enable paid services without approval.
- Start with staging and small resource sizes.
- Explain potential costs before any cloud provisioning.
- Recommend a budget and billing alerts.
- Include resource tags and cleanup instructions.
- Do not invent monthly costs. Use AWS Pricing Calculator assumptions and record region, date, and usage.
- Never request credentials in chat. Explain secure local configuration.

## 12. Documentation deliverables

Maintain these files and keep them synchronized with implementation:

- `README.md` — overview, prerequisites, quick start, local run, deployment, teardown, limitations.
- `CLAUDE.md` — persistent project engineering instructions.
- `docs/architecture.md` — components, request flow, deployment flow, Mermaid diagrams.
- `docs/requirements.md` — functional and non-functional requirements with acceptance criteria.
- `docs/implementation-plan.md` — phases, tasks, exit criteria.
- `docs/security.md` — threat model and controls.
- `docs/testing-strategy.md` — test plan and evidence.
- `docs/operations-runbook.md` — deploy, verify, troubleshoot, rollback, restore, teardown.
- `docs/cost-management.md` — cost drivers, estimate assumptions, budget and cleanup.
- `docs/adr/` — Architecture Decision Records for important choices.

## 13. Development workflow

Work phase by phase. Do not generate the entire system in one uncontrolled pass.

For each phase:
1. State the goal and files to be changed.
2. Explain key design choices.
3. Implement the smallest complete increment.
4. Run relevant formatters, tests, linters, type checks, and validators.
5. Fix failures before moving on.
6. Update documentation.
7. Summarize changed files, commands run, actual results, limitations, and next phase.

The developer primarily uses Windows PowerShell. Provide PowerShell commands first. Clearly identify commands that require WSL/Linux/macOS. Explain commands before asking the user to run them.

If a tool, cloud account, domain, or credential is unavailable, do not fake a successful result. Implement what can be verified locally and clearly list what remains blocked.

## 14. Definition of success

The finished repository should allow another developer to:
- Understand the architecture from the documentation.
- Run the sample API locally.
- Build and run the Docker image.
- Run CI checks on a pull request.
- Review and validate Terraform safely.
- Configure OIDC without storing long-lived AWS keys.
- Deploy to staging after explicit setup and approval.
- Verify health, logs, and service state.
- Understand costs, security limitations, rollback, and teardown.

A feature is complete only when implemented, tested, and documented. Clearly label each feature as:
- Implemented and locally tested.
- Implemented and cloud-tested.
- Implemented but not yet tested.
- Planned / not implemented.

## Start now

Begin with repository inspection and the design report. Do not provision cloud resources. Wait for my approval of the architecture and Phase 1 plan before making substantial code changes.
