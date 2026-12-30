# Environments

| | Staging | Production |
|---|---|---|
| Purpose | Short-lived testing with synthetic data | Reference only. Not deployed: it exceeds the zero budget (ADR-006) |
| Tasks | Public subnets, public addresses | Private subnets behind NAT Gateways |
| Access | HTTP, from listed addresses only | HTTPS, from anywhere |
| Database | One zone, 1 day of backups | Standby in a second zone, 14 days of backups |
| Deleting it | Removes everything, including data and backups | Blocked by deletion protection |
| Logs | 7 days | 90 days |
| Alarm emails | Optional | Required |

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

1. Connect GitHub, as described below.
2. Run the **Deploy staging** workflow. It takes the image that CI built and signed for this commit, pushes it and runs the migrations, which also create the API's database user. It warns that no API task is running; that is expected here.
3. Set `desired_count = 1`, then plan and apply again.
4. Run the workflow again. The API now starts from the image that was pushed, and the workflow verifies it.
5. Open `http://<load_balancer_dns_name>/ready` from an allowed address.
6. If you set `alert_email`, open the confirmation link that AWS sent. Alarms are not delivered before that.

## Connect GitHub

Do this in the repository settings on GitHub, under **Environments**:

1. Create an environment named `staging`.
2. Under **Deployment branches and tags**, allow only `main`.
3. Add an environment **secret** named `AWS_DEPLOY_ROLE_ARN`. Its value is `deploy_role_arn` from `terraform output environment`. It is not a password; storing it as a secret keeps the account ID out of public logs.

For production, create a second environment named `production` in the same way, with the role from production's own output. In addition, turn on **Required reviewers**, add at least one, and turn off **Allow administrators to bypass configured protection rules**. The **Deploy production** workflow refuses to run without a reviewer (ADR-014).

No AWS access keys are needed. If AWS refuses the role, compare the token format that GitHub uses with ADR-003:

```powershell
gh api repos/sagne-dev/cloud-devsecops-blueprint/actions/oidc/customization/sub
```

## Destroy staging

This **permanently deletes** the database, its backups and all images. Do it after every test, because the resources cost money while idle:

```powershell
terraform plan -destroy -out destroy.tfplan
terraform apply destroy.tfplan
```

Then check in the AWS console that nothing is left.
