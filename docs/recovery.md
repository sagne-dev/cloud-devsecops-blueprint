# Database Recovery

> **Not tested on AWS.** The steps follow the AWS documentation. Practice them in staging before relying on them.

## What can be recovered

| | Staging | Production |
|---|---|---|
| Backups kept | 1 day | 14 days |
| Restore to | Any second in that period, except about the last 5 minutes | Same |
| After deleting the environment | Nothing | Final snapshot |

AWS saves changes [every 5 minutes](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html), so a restore can lose about that much. How long a restore takes has not been measured.

A restore always creates a **new** database. The original is not changed, and both are billed until one is deleted.

## Which problem do you have?

| Problem | Action |
|---|---|
| A bad API version, data is correct | Return to the earlier version (`docs/operations-runbook.md`). Do not restore |
| A few rows are wrong or deleted | Do steps 1 to 3, then copy those rows back by hand. Do not switch |
| Much of the data is wrong, or the database is lost | Do all steps |

## Steps

These create billable resources and interrupt the API. Get approval first, and agree which point in time to restore to: **everything written after it is missing from the restored database.**

Run the commands in one PowerShell window, signed in with short-lived credentials, from the environment's folder (`terraform/environments/staging`). `TF_DATA_DIR` must be set as in `terraform/environments/README.md`.

### 1. Stop changes

If wrong data is still being written, stop the API. This makes it unavailable:

```powershell
$name = "cloud-devsecops-staging"
aws ecs update-service --cluster $name --service api --desired-count 0
```

### 2. Restore into a new database

Look up the current settings. Without them, AWS would use defaults that allow different network access and do not require TLS:

```powershell
$database = (aws rds describe-db-instances --db-instance-identifier $name | ConvertFrom-Json).DBInstances[0]
$database.LatestRestorableTime
```

Choose a time in UTC that is not later than the one shown. For production, also add `--multi-az --deletion-protection`:

```powershell
aws rds restore-db-instance-to-point-in-time `
  --source-db-instance-identifier $name `
  --target-db-instance-identifier "$name-restored" `
  --restore-time "2026-12-29T10:15:00Z" `
  --db-subnet-group-name $database.DBSubnetGroup.DBSubnetGroupName `
  --vpc-security-group-ids $database.VpcSecurityGroups[0].VpcSecurityGroupId `
  --db-parameter-group-name $database.DBParameterGroups[0].DBParameterGroupName `
  --no-publicly-accessible
```

```powershell
aws rds wait db-instance-available --db-instance-identifier "$name-restored"
```

If the original no longer exists, `describe-db-instances` fails. Take these values from the Terraform state instead, and restore from the final snapshot with `aws rds restore-db-instance-from-db-snapshot`.

### 3. Check the data

The database is private, so check it from inside the network. This starts one task that reads the number of notes and the time of the newest one. It changes nothing:

```powershell
$environment = terraform output -json environment | ConvertFrom-Json
$restored = (aws rds describe-db-instances --db-instance-identifier "$name-restored" | ConvertFrom-Json).DBInstances[0]
@{
  cluster              = $name
  taskDefinition       = "$name-api"
  launchType           = 'FARGATE'
  networkConfiguration = $environment.migration_task.network
  overrides            = @{
    containerOverrides = @(@{
      name        = 'api'
      command     = @('dist/database/inspect.js')
      environment = @(@{ name = 'DB_HOST'; value = $restored.Endpoint.Address })
    })
  }
} | ConvertTo-Json -Depth 10 | Set-Content -Encoding ascii "$env:TEMP\check-restore.json"
aws ecs run-task --cli-input-json "file://$env:TEMP\check-restore.json"
```

After about a minute, read the result. `newest` must be shortly before the chosen time:

```powershell
aws logs tail $environment.log_group_name --since 10m --filter-pattern "{ $.notes = * }"
```

If the password was changed after the chosen time, this check cannot sign in: the restored database still has the old one. Do step 5 first in that case, then repeat the check.

### 4. Switch by renaming

The API finds its database by a DNS name that contains the database name. Giving the restored database the original name therefore needs no change to the API. AWS restarts each database, and the new name takes [about 10 minutes](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_RenameInstance.html) to work:

```powershell
aws rds modify-db-instance --db-instance-identifier $name --new-db-instance-identifier "$name-old" --apply-immediately
```

Wait until the AWS console shows `cloud-devsecops-staging-old` as available. Then:

```powershell
aws rds modify-db-instance --db-instance-identifier "$name-restored" --new-db-instance-identifier $name --apply-immediately
```

### 5. Give the owner a new managed password

For PostgreSQL, AWS [cannot do this during the restore](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-secrets-manager.html). Before the switch, use `"$name-restored"` instead of `$name`:

```powershell
aws rds modify-db-instance --db-instance-identifier $name --manage-master-user-password --apply-immediately
```

### 6. Update Terraform

Terraform still tracks the old database by its internal ID. Without this step, the next apply would act on the **wrong database**. These commands change the remote state, so they need approval:

```powershell
terraform state rm module.environment.module.database.aws_db_instance.this
terraform import module.environment.module.database.aws_db_instance.this $name
terraform plan -out recovery.tfplan
```

Stop if the plan replaces or deletes the database. Expected changes are backup and password settings, the owner secret's address, and the number of API tasks if step 1 was used. After approval, run `terraform apply recovery.tfplan`.

### 7. Start the API and check

1. Run the **Deploy staging** workflow. It applies missing migrations and sets the API's database password again.
2. Check `/ready` and read some notes.
3. Confirm that the alarms are quiet.

### 8. Clean up

Keep `cloud-devsecops-staging-old` until the owner confirms that nothing is missing. Deleting it is permanent and needs approval. In staging, Terraform's setting to delete automated backups does not apply to it any more, so check for leftover backups and snapshots.

## Practice locally

This tests the backup format, the permissions of the API's user and the check from step 3. It does **not** test an RDS restore. Start the project in Docker first (`README.md`), then run from the repository root:

```powershell
docker compose exec postgres createdb -U app app_restore
docker compose exec postgres sh -c "pg_dump -U app -Fc app | pg_restore -U app -d app_restore --exit-on-error"
docker compose --profile app run --rm --no-deps -e DB_NAME=app api dist/database/inspect.js
docker compose --profile app run --rm --no-deps -e DB_NAME=app_restore api dist/database/inspect.js
docker compose exec postgres dropdb -U app app_restore
```

Both checks must show the same number of notes and the same newest time. The last command deletes only the copy.
