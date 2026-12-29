# ADR-011: Deploy staging by hand with a small script

- Status: Accepted (not cloud-tested)
- Date: 2026-12-29. Changed the same day by ADR-013: the image now comes from CI

## Context

A deployment pushes an image, runs migrations, then updates the API. It needs AWS access, and staging exists only for short periods (ADR-006).

## Decision

- **Started by hand, from `main` only.** Deploying on every merge would fail whenever staging does not exist.
- **CI must have passed for the same commit.** The workflow checks this itself, so it does not depend on branch protection.
- **Two jobs, and only the last can reach AWS.** Building runs third-party code, so CI does it without AWS access. The deployment takes the finished image from CI and verifies its signature (ADR-013).
- **`scripts/deploy-ecs.mjs` controls ECS** through the AWS CLI, which GitHub's runners already include. The logic has unit tests with an imitation of ECS. The alternative, AWS's own GitHub Actions, would add dependencies.
- **Success means the new version is running.** The usual `aws ecs wait services-stable` also succeeds after an automatic rollback, so the script follows the new version instead.
- **Application logs are not printed**, because workflow logs in this repository are public.

## Consequences

- The workflow does not call `/ready`: staging accepts only listed addresses, and GitHub's runners are not among them. Someone must check it from an allowed address.
- With `desired_count = 0`, a deployment succeeds without starting the API. The workflow shows a warning.
- If a migration succeeds and the API update fails, the database keeps the new schema.
- Task definitions registered by a deployment do not have the cost tags that Terraform adds.
- There is no production workflow yet. It needs a protected GitHub Environment with a required reviewer.
