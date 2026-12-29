# ADR-010: Deploy to ECS with automatic rollback

- Status: Accepted (Terraform written, not cloud-tested)
- Date: 2026-12-28

## Context

A broken version must not replace a working one. Terraform and the deployment pipeline must also not fight over which version is running.

## Decision

- **Rolling deployment with a circuit breaker.** ECS starts new tasks before stopping old ones. If the new tasks keep failing, it returns to the last completed deployment.
- **Terraform creates the service; deployments choose the version.** Terraform ignores changes to the running task definition. Otherwise the next `apply` could put an old version back.
- **Images are identified by commit SHA or digest.** Terraform rejects tags such as `latest`.
- **Migrations are a separate one-off task** that uses the same image. It must succeed before the API is updated.
- **Each task has its own startup role.** Only the migration role can read the database owner's password. The application itself gets no AWS credentials.

## First deployment

The API cannot start in an empty environment, so the order matters:

1. Apply Terraform with `desired_count = 0`.
2. Push the image to the registry.
3. Run the `migrate` task and check that it exits with code 0. This also creates the API's database user.
4. Apply with `desired_count = 1` or more.

## Consequences

- The first deployment has nothing to roll back to.
- A rollback restores the application only, never the database. Migrations must keep working with the previous version.
- `/health` does not check the database, so a version that cannot reach it still counts as healthy. Deployments must also check `/ready`.
- Changes to a task's settings in Terraform, such as memory, take effect at the next deployment and not during `apply`. The deployment script therefore starts from the newest task definition (ADR-011).
- During a deployment, up to twice as many tasks run and are billed.
