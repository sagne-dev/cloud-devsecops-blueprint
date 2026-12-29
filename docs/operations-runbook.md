# Operations Runbook

## Before deployment

- Confirm target environment and AWS account.
- Confirm current Git commit and immutable image tag.
- Review CI and security scan results.
- Review Terraform plan if infrastructure changes are included.
- Confirm database migration compatibility and backup status.
- Confirm approval for production.

For a new environment, follow the order in ADR-010: the image and migrations come before the first API task.

## Deploy to staging

Not tested on AWS. Set up the environment first (`terraform/environments/README.md`).

1. Wait until CI has passed on `main`.
2. On GitHub, open **Actions → Deploy staging → Run workflow** and choose `main`.
3. When it succeeds, open `/ready` from an allowed address. The workflow cannot do this itself (ADR-011).

If the migration fails, the API still runs the previous version. The reason is in the `migrate` log stream in CloudWatch.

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
- Check whether ECS already rolled back by itself (ADR-010).
- Inspect GitHub Actions logs and ECS service events.
- Identify whether failure is image, configuration, permission, networking, or database related.
- Roll back to the last known-good immutable image if appropriate.
- Verify health and data integrity.
- Record the incident and corrective action.

Do not assume rolling back an application image reverses a database migration.

### Return to an earlier version by hand

Not tested on AWS. Use this when a version started correctly but misbehaves; ECS only rolls back versions that fail to start. Check first that the earlier version works with the current database schema.

List the newest versions, find the image of the one you want, then switch to it:

```powershell
aws ecs list-task-definitions --family-prefix cloud-devsecops-staging-api --sort DESC --max-items 5
aws ecs describe-task-definition --task-definition cloud-devsecops-staging-api:<number> --query taskDefinition.containerDefinitions[0].image
aws ecs update-service --cluster cloud-devsecops-staging --service api --task-definition cloud-devsecops-staging-api:<number>
```

Then revert the faulty commit on `main`. Otherwise the next deployment brings it back.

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

## Update the RDS certificates

`app/certs/rds-global-bundle.pem` contains Amazon's public RDS certificates. Update it when AWS announces new ones. If the server's certificate is not covered, the API cannot connect.

```powershell
Invoke-WebRequest https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem -OutFile app/certs/rds-global-bundle.pem
```

Review the change, then deploy a new image before RDS switches certificates.

## Teardown

- Confirm environment, account, and region.
- Identify persistent data and backups.
- Obtain explicit approval.
- Run and review a destroy plan.
- Preserve required backups and state history.
- Verify resources are removed and billing is monitored.

Never run destroy automatically from a normal CI workflow.
