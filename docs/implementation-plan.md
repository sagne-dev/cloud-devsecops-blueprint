# Implementation Plan

Implement in small phases. Do not skip validation or provision cloud resources without approval. The project follows the zero-dollar plan in ADR-006.

## Phase 0 — Repository discovery and design

- Inspect existing files, Git status, branches, and conventions.
- Confirm account, region, domain availability, budget, and target branch names.
- Finalize architecture and file structure.
- Record assumptions and decisions in ADRs.

**Exit criteria:** architecture and plan reviewed; no cloud resources created.

## Phase 1 — Sample application

- Create TypeScript + Express API.
- Organize config, routes, controllers, services, repositories, middleware, database, and utilities.
- Add `/health` and `/ready`.
- Add configuration validation and structured logging.
- Add unit and integration tests.
- Add lint, format, and typecheck scripts.

**Exit criteria:** app runs and tests locally.

**Status:** Complete, locally tested 2026-12-26. Evidence is in `docs/testing-strategy.md`.

## Phase 2 — Docker

- Add multi-stage Dockerfile.
- Use a non-root runtime user.
- Add `.dockerignore`.
- Add container health check where appropriate.
- Build and run locally.
- Document image size and runtime behavior.

**Exit criteria:** container builds and health endpoint works.

**Status:** Complete, locally tested 2026-12-26. Evidence is in `docs/testing-strategy.md`.

## Phase 3 — CI security gates

- Add GitHub Actions pull-request workflow.
- Run install from lockfile, lint, typecheck, tests, and build.
- Add Gitleaks.
- Add Semgrep or an equivalent SAST check.
- Add dependency vulnerability scanning.
- Add Trivy image scan.
- Define severity thresholds and documented exceptions.

**Exit criteria:** intentionally failing test or scan causes CI failure; no cloud deployment yet.

**Status:** Implemented 2026-12-26. All checks pass on GitHub, and each scanner was shown to reject bad input locally. Since 2026-12-30, a GitHub ruleset requires a pull request and the `CI passed` check on `main`, and a deliberately failing pull request was blocked.

## Phase 4 — Terraform foundation

- Create bootstrap documentation and isolated remote state.

Delivered in four reviewable parts:

- **4a Foundation:** state bootstrap, VPC and subnets, security groups.
  Status: written, validated and tested with a mocked provider. Not cloud-tested.
- **4b Data:** ECR, RDS in private subnets, Secrets Manager, and a limited database user for the application.
  Status: the database user works on local PostgreSQL. The Terraform code is written, validated and tested with a mocked provider. Not cloud-tested.
- **4c Compute:** ECS cluster/task/service with deployment rollback, ALB, CloudWatch logs, and the RDS certificates in the image.
  Status: written, validated and tested with a mocked provider. Verified database encryption works locally. Not cloud-tested.
- **4d Environments:** staging and production roots with separate state/configuration.
  Status: written, validated and tested with a mocked provider. A plan against a real account is still open, because it needs an AWS account.

**Exit criteria:** `terraform fmt -check`, `terraform validate`, and reviewed plan pass. Apply only after approval.

## Phase 5 — OIDC and deployment

- Configure GitHub OIDC provider and restricted IAM role.
- Scope trust to exact repository and staging branch/environment.
- Scope permissions to required ECR/ECS operations.
- Build and push immutable image tags.
- Deploy staging and wait for service stability.
- Add health verification and failure reporting.
- Add production protected environment and approval gate.

**Exit criteria:** staging deployment verified; production remains approval-gated.

**Status:** Code written 2026-12-29 and tested without AWS. The exit criteria are **not met**. Still open:

- Create the `staging` GitHub Environment and run a real deployment. This needs an AWS account.
- Check that AWS refuses other branches and environments.
- Set up the approval step for production on GitHub and see it work. The workflow was written 2026-12-30 (ADR-014).

## Phase 6 — Operations and resilience

- Configure log retention.
- Add useful CloudWatch metrics and alarms.
- Document backup/restore and incident runbooks.
- Test application rollback in staging.
- Document database migration compatibility.

**Exit criteria:** operational procedures tested or clearly marked untested.

**Status:** Written 2026-12-29. The exit criterion is met by marking: backup, restore and migration compatibility were tested on local PostgreSQL; everything that needs AWS is marked untested. Still open:

- Test rollback in staging.
- Restore an RDS backup, and confirm that alarm emails arrive.

## Phase 7 — Optional advanced capabilities

- Cloudflare DNS/WAF/rate limiting.
- Pull-request preview environments with automatic cleanup.
- Cost reporting and budget alerts.
- Policy-as-code checks.
- Software bill of materials (SBOM) and image provenance/attestation.

Each advanced feature must have tests, documentation, and a cost/security review.

**Status:** The parts that cost nothing were written 2026-12-29 (ADR-013):

- Budget alert: tested without AWS.
- Policy rules, contents list (SBOM) and signed images: working in CI.
- Cloudflare: not started. It needs a domain.
- Preview environments: not started. They need a budget.

## Phase 8 — Portfolio quality

- Final architecture diagrams.
- Setup and teardown guides.
- Screenshots and sanitized workflow logs.
- Demo video script.
- ADRs and cost estimate.
- Known limitations and future work.
- Verify every README claim against actual implementation.

**Status:** Written 2026-12-29. Still open:

- Screenshots and logs of a real deployment. This needs an AWS account. For now there is one screenshot of a passing CI run.
- Record a longer demo of the setup and daily use. The 54-second video (`site/public/demo.mp4`) shows the idea and the evidence, not the setup.

**Added 2026-12-31:** a project site in `site/`, published on GitHub Pages (ADR-015).
