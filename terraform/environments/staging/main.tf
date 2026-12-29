# Short-lived: create, test, destroy. Costs less than production, but is less isolated (ADR-006).

locals {
  region = "us-east-1"
}

module "environment" {
  source = "../../modules/environment"

  name               = "cloud-devsecops-staging"
  vpc_cidr           = "10.0.0.0/16"
  availability_zones = ["${local.region}a", "${local.region}b"]

  # No NAT Gateway and no certificate: access is limited to known addresses instead.
  private_tasks   = false
  certificate_arn = null
  ingress_cidrs   = var.allowed_cidrs

  image_tag     = var.image_tag
  desired_count = var.desired_count
  alert_email   = var.alert_email

  # Holds synthetic data only, so nothing needs to survive.
  disposable            = true
  multi_az_database     = false
  backup_retention_days = 1
  log_retention_days    = 7

  # The numbers are permanent GitHub IDs, so a renamed or recreated repository is not trusted.
  github_repository  = "sagne-dev@236485767/cloud-devsecops-blueprint@1512303107"
  github_environment = "staging"
}
