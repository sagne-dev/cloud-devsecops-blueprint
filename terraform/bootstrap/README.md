# Terraform state bootstrap

Creates what every environment in the account shares: an encrypted, versioned S3 bucket for Terraform state, the identity provider that lets AWS verify GitHub Actions tokens, and a budget that warns about spending. Run it once per AWS account, before anything else.

> **Not cloud-tested.** Applying it needs an AWS account and explicit approval. Do not run `apply` until then.

## Why it is separate

Terraform needs somewhere to store state before it can create anything, including the bucket itself. So this configuration starts with a local state file, then moves that file into the bucket it created.

## First run

Sign in to AWS with short-lived credentials (`aws login` or IAM Identity Center), never the root user. Then, from this directory in PowerShell:

```powershell
$env:TF_DATA_DIR = "$HOME\.terraform-data\cloud-devsecops\bootstrap"   # keeps large files out of OneDrive
Copy-Item terraform.tfvars.example terraform.tfvars   # then fill in your values
terraform init
terraform plan -out bootstrap.tfplan
```

Review the plan. It must only create S3 resources, one IAM identity provider and one budget, in the account you expect. An account can have only one provider for GitHub: if it already exists, import it instead. After approval:

```powershell
terraform apply bootstrap.tfplan
```

Check in **Billing → Budgets** that the budget exists and names your address. It is free, but it only warns and can be a day late.

Then create `backend.tf` with the bucket name from the output:

```hcl
terraform {
  backend "s3" {
    bucket       = "cloud-devsecops-tfstate-<account-id>"
    key          = "bootstrap/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

Move the local state into the bucket, check that `terraform plan` reports no changes, then delete the local `terraform.tfstate*` files:

```powershell
terraform init -migrate-state
```

## Layout and access

- Each configuration has its own key: `bootstrap/`, `staging/` and `production/`, each followed by `terraform.tfstate`.
- **Locking** uses S3 itself (`use_lockfile`). No DynamoDB table is needed.
- **State can contain secrets.** Anyone who can read it can read them. The GitHub deployment roles have no access to it, because deployments do not run Terraform.

## Recovery

- **Damaged state:** stop all Terraform runs, list the object's versions in S3, and copy the last good version over the current one. Run `terraform plan` and check it before applying. Replaced versions are kept for 90 days.
- **Stuck lock:** confirm that nobody is running Terraform, then use `terraform force-unlock <lock-id>`.
- **Lost state:** the resources still exist. Bring them back under management with `import` blocks.

## Teardown

`prevent_destroy` blocks deletion of the bucket on purpose. Destroy every environment first; without its state, Terraform can no longer manage or remove those resources.
