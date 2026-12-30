# Operations Runbook

## Before deployment

- Confirm target environment and AWS account.
- Confirm current Git commit and immutable image tag.
- Review CI and security scan results.
- Review Terraform plan if infrastructure changes are included.
- Confirm database migration compatibility (`docs/database-migrations.md`) and backup status.
- Confirm approval for production.

For a new environment, follow the order in ADR-010: the image and migrations come before the first API task.

## Deploy to staging

Not tested on AWS. Set up the environment first (`terraform/environments/README.md`).

1. Wait until CI has passed on `main`.
2. On GitHub, open **Actions → Deploy staging → Run workflow** and choose `main`.
3. When it succeeds, open `/ready` from an allowed address. The workflow cannot do this itself (ADR-011).

If the migration fails, the API still runs the previous version. The reason is in the `migrate` log stream in CloudWatch.

## Deploy to production

Not tested on AWS. Production does not exist, because it exceeds the budget (ADR-006).

1. Deploy the same commit to staging and verify it, as described below.
2. Open **Actions → Deploy production → Run workflow** and choose `main`. If the first job fails, its message says what is missing (ADR-014).
3. A reviewer opens the waiting run, checks the commit and the list under "Before deployment", then selects **Review deployments** and approves. Do this within 7 days of the CI run.
4. Verify production, as described below.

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

Not tested on AWS. Use this when a version started correctly but misbehaves; ECS only rolls back versions that fail to start. Check first that the earlier version works with the current database schema (`docs/database-migrations.md`). `/ready` does not check this, so also read some notes afterwards.

List the newest versions, find the image of the one you want, then switch to it:

```powershell
aws ecs list-task-definitions --family-prefix cloud-devsecops-staging-api --sort DESC --max-items 5
aws ecs describe-task-definition --task-definition cloud-devsecops-staging-api:<number> --query taskDefinition.containerDefinitions[0].image
aws ecs update-service --cluster cloud-devsecops-staging --service api --task-definition cloud-devsecops-staging-api:<number>
```

Then revert the faulty commit on `main`. Otherwise the next deployment brings it back.

## Respond to an incident

Not practiced yet.

1. **Note the time** and what users see. Write down each action and when you took it.
2. **Find out what changed.** Most incidents follow a deployment, a Terraform apply or a changed setting.
3. **Limit the damage before looking for the cause.** If a deployment caused it, return to the earlier version. If data is being damaged, stop the API.
4. **Find the cause** with the alarm table and the logs below.
5. **Confirm recovery:** `/ready`, reading some notes, and quiet alarms.
6. **Record** the cause, the impact and one change that prevents a repeat.

If a credential may be exposed, start with "Incident response" in `docs/security.md`.

### Alarms

Alarms are sent by email when they start and when they end. Nothing arrives until someone opens the confirmation link that AWS sends to `alert_email`. Names start with the environment, for example `cloud-devsecops-staging-api-errors`. ADR-012 explains the choices.

| Alarm | Meaning | First steps |
|---|---|---|
| `no-healthy-tasks` | The API is down | Read the ECS service events and the reason why the last task stopped. Common causes: image, secret or network settings |
| `api-errors` | The API answers with errors | Search the logs for errors. After a deployment, suspect the version or its migration |
| `load-balancer-errors` | The load balancer gets no usable answer | Check whether tasks are restarting or overloaded |
| `slow-responses` | The slowest 5% take over 1 second | Compare with `database-cpu-high` and `api-cpu-high`. Look for slow requests in the logs |
| `api-memory-high` | Tasks are close to their memory limit | If it keeps growing after a deployment, return to the earlier version. Otherwise, increase memory |
| `api-cpu-high` | Tasks are short of CPU | Check for unusual traffic, then add tasks |
| `database-storage-low` | Less than 20% of the disk is left | Increase the storage. It cannot be reduced later |
| `database-cpu-high` | The database is overloaded | Look for slow queries and unusual traffic, or a missing index |

Changes to tasks, memory or storage go through Terraform, with a reviewed plan.

### Search the logs

Show recent errors:

```powershell
aws logs tail /ecs/cloud-devsecops-staging --since 1h --filter-pattern "{ $.level >= 50 }"
```

For more, open **CloudWatch → Logs Insights** and choose the log group. AWS bills by the amount of data searched, so keep the time range short.

Failed requests:

```text
fields @timestamp, req.method, req.path, res.statusCode, req.id
| filter res.statusCode >= 500
| sort @timestamp desc
```

Slowest requests, in milliseconds:

```text
fields @timestamp, req.method, req.path, responseTime
| filter req.path != "/health"
| sort responseTime desc
| limit 20
```

Error responses contain a `requestId`. Everything the API logged for that request:

```text
fields @timestamp, level, msg, err.message
| filter req.id = "<requestId>"
```

## Database recovery

Follow `docs/recovery.md`. Not tested on AWS.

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
