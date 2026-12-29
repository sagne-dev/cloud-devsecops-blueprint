# Written and checked, but never deployed: it exceeds the project's zero budget (ADR-006).

locals {
  region = "us-east-1"
}

module "environment" {
  source = "../../modules/environment"

  name               = "cloud-devsecops-production"
  vpc_cidr           = "10.1.0.0/16"
  availability_zones = ["${local.region}a", "${local.region}b"]

  private_tasks   = true
  certificate_arn = var.certificate_arn
  ingress_cidrs   = ["0.0.0.0/0"]

  image_tag     = var.image_tag
  desired_count = var.desired_count
  alert_email   = var.alert_email

  disposable            = false
  multi_az_database     = true
  backup_retention_days = 14
  log_retention_days    = 90

  # The numbers are permanent GitHub IDs, so a renamed or recreated repository is not trusted.
  github_repository  = "sagne-dev@236485767/cloud-devsecops-blueprint@1512303107"
  github_environment = "production"
}
