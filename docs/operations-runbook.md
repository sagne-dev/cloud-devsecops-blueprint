# Operations Runbook

## Before deployment

- Confirm target environment and AWS account.
- Confirm current Git commit and immutable image tag.
- Review CI and security scan results.
- Review Terraform plan if infrastructure changes are included.
- Confirm database migration compatibility and backup status.
- Confirm approval for production.

## Deployment verification

- Confirm ECS service reaches steady state.
- Confirm desired and running task counts.
- Confirm ALB target health.
- Call `/health` and `/ready`.
- Check application logs for startup errors.
- Check database connectivity.
- Confirm alarms are not firing.

## Failed deployment

- Stop further promotion.
- Inspect GitHub Actions logs and ECS service events.
- Identify whether failure is image, configuration, permission, networking, or database related.
- Roll back to the last known-good immutable image if appropriate.
- Verify health and data integrity.
- Record the incident and corrective action.

Do not assume rolling back an application image reverses a database migration.

## Database recovery

- Follow the configured backup and restore process.
- Confirm restore point and data-loss window with the owner.
- Restore into an isolated target where possible.
- Verify schema and application compatibility before switching traffic.

## Change the application's database password

Not tested on AWS. Expect a short interruption, because running tasks keep using the old password.

1. Increase `application_password_version` by one, then review and apply the plan with approval.
2. Run the migration task. It gives the database user the new password.
3. Immediately force a new ECS deployment, so the API reads the new secret.
4. Check `/ready`.

## Teardown

- Confirm environment, account, and region.
- Identify persistent data and backups.
- Obtain explicit approval.
- Run and review a destroy plan.
- Preserve required backups and state history.
- Verify resources are removed and billing is monitored.

Never run destroy automatically from a normal CI workflow.
