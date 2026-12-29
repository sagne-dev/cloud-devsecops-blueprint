# Teardown

## Local

Stop everything and keep your notes:

```powershell
docker compose --profile app down
```

To also **permanently delete** the local database, add `-v`. The downloaded scanners and images stay until you remove them in Docker Desktop.

## AWS

> **Not tested on AWS.** Destroying is permanent. Check the account and get approval before every step.

The order matters:

| Step | What | What is lost |
|---|---|---|
| 1 | Staging | Database, backups, images and logs. Nothing can be recovered |
| 2 | Production, if it exists | Same, except a snapshot that you take by hand first |
| 3 | State bucket, GitHub identity and budget alert | The record of what Terraform manages. It must be last: without it, Terraform cannot remove anything |

### 1. Staging

No deployment may be running. Follow "Destroy staging" in `terraform/environments/README.md`.

### 2. Production

Deletion protection blocks this on purpose. It covers the load balancer and the database, and the image registry must be empty.

1. Save anything that must be kept.
2. Set `disposable = true` in a reviewed pull request, then plan and apply. This turns the protection off, and also turns off the final snapshot.
3. Take a snapshot by hand if the data matters: `aws rds create-db-snapshot`.
4. Plan the destruction with `terraform plan -destroy`, review it, then apply it.

### 3. State bucket

Only when no environment is left. `prevent_destroy` blocks Terraform from deleting the bucket. To remove it, move the state back to a local file, remove that setting, empty the bucket including old versions, then destroy.

If you plan to test again, keep it: an almost empty bucket costs next to nothing.

### 4. Check that nothing is left

Resources outside Terraform are the usual cause of surprise bills:

- Snapshots and automated backups in RDS, and a database left over from a recovery (`-old`).
- Load balancers, NAT Gateways and Elastic IP addresses in the EC2 and VPC consoles.
- Log groups and secrets.
- **Billing → Bills**, again two days later, because usage appears with a delay.

On GitHub, delete the `staging` environment. Its role no longer exists.
