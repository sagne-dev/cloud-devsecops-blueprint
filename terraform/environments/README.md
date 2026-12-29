# Environments

| | Staging | Production |
|---|---|---|
| Purpose | Short-lived testing with synthetic data | Reference only. Not deployed: it exceeds the zero budget (ADR-006) |
| Tasks | Public subnets, public addresses | Private subnets behind NAT Gateways |
| Access | HTTP, from listed addresses only | HTTPS, from anywhere |
| Database | One zone, 1 day of backups | Standby in a second zone, 14 days of backups |
| Deleting it | Removes everything, including data and backups | Blocked by deletion protection |
| Logs | 7 days | 90 days |

Both use `terraform/modules/environment`. Settings that define an environment are in its `main.tf`. Values that differ per person or deployment are in `terraform.tfvars`, which Git ignores.

> **Not cloud-tested.** These steps create billable resources. They need an AWS account, a dated cost estimate and explicit approval.

## First deployment to staging

Create the state bucket first: see `terraform/bootstrap/README.md`. Sign in with short-lived credentials, then run this from `terraform/environments/staging` in PowerShell:

```powershell
$env:TF_DATA_DIR = "$HOME\.terraform-data\cloud-devsecops\environments\staging"   # one folder per environment
Copy-Item terraform.tfvars.example terraform.tfvars   # then fill in your values
terraform init -backend-config="bucket=cloud-devsecops-tfstate-<account-id>"
terraform plan -out staging.tfplan
```

Set `image_tag` to the commit you will deploy (`git rev-parse HEAD`) **before the first apply**. Later changes to it do not reach the running service: deployments choose the version (ADR-010).

Check that the plan names the right account and only creates resources. After approval:

```powershell
terraform apply staging.tfplan
```

With `desired_count = 0` this starts no API tasks. Next:

1. Build the image from that commit, tag it with the same SHA, and push it to `repository_url`.
2. Run the migration task and check that it exits with code 0. It also creates the API's database user:

   ```powershell
   $e = terraform output -json environment | ConvertFrom-Json
   $network = $e.migration_task.network | ConvertTo-Json -Depth 5 -Compress
   aws ecs run-task --cluster $e.cluster_name --task-definition $e.migration_task.family --launch-type FARGATE --network-configuration $network
   ```

   This needs PowerShell 7. Older versions remove the quotes from the JSON.
3. Set `desired_count = 1`, then plan and apply again.
4. Open `http://<load_balancer_dns_name>/ready` from an allowed address.

Phase 5 automates steps 1 and 2.

## Destroy staging

This **permanently deletes** the database, its backups and all images. Do it after every test, because the resources cost money while idle:

```powershell
terraform plan -destroy -out destroy.tfplan
terraform apply destroy.tfplan
```

Then check in the AWS console that nothing is left.
