# Connects all modules into one environment. Staging and production both use this, so they
# differ only in the values they pass.

locals {
  # A certificate decides between HTTPS and HTTP for both the load balancer and its
  # security group.
  ingress_port     = var.certificate_arn == null ? 80 : 443
  application_port = 3000
}

module "networking" {
  source = "../networking"

  name               = var.name
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  enable_nat_gateway = var.private_tasks
}

module "security" {
  source = "../security"

  name             = var.name
  vpc_id           = module.networking.vpc_id
  application_port = local.application_port
  ingress_port     = local.ingress_port
  ingress_cidrs    = var.ingress_cidrs
}

module "registry" {
  source = "../registry"

  name       = var.name
  disposable = var.disposable
}

module "database" {
  source = "../database"

  name                  = var.name
  subnet_ids            = module.networking.database_subnet_ids
  security_group_id     = module.security.database_security_group_id
  multi_az              = var.multi_az_database
  backup_retention_days = var.backup_retention_days
  disposable            = var.disposable
}

module "load_balancer" {
  source = "../load-balancer"

  name              = var.name
  vpc_id            = module.networking.vpc_id
  subnet_ids        = module.networking.public_subnet_ids
  security_group_id = module.security.load_balancer_security_group_id
  application_port  = local.application_port
  certificate_arn   = var.certificate_arn
  disposable        = var.disposable
}

module "compute" {
  source = "../compute"

  name           = var.name
  image          = "${module.registry.repository_url}:${var.image_tag}"
  repository_arn = module.registry.repository_arn
  desired_count  = var.desired_count

  # Without a NAT Gateway, tasks need a public address to reach AWS services (ADR-006).
  subnet_ids        = var.private_tasks ? module.networking.application_subnet_ids : module.networking.public_subnet_ids
  assign_public_ip  = !var.private_tasks
  security_group_id = module.security.application_security_group_id
  target_group_arn  = module.load_balancer.target_group_arn
  application_port  = local.application_port

  database = {
    host = module.database.host
    port = module.database.port
    name = module.database.database_name
  }
  application_secret_arn = module.database.application_secret_arn
  owner_secret_arn       = module.database.owner_secret_arn

  log_retention_days = var.log_retention_days
}

module "observability" {
  source = "../observability"

  name                     = var.name
  alert_email              = var.alert_email
  load_balancer_arn_suffix = module.load_balancer.arn_suffix
  target_group_arn_suffix  = module.load_balancer.target_group_arn_suffix
  cluster_name             = module.compute.cluster_name
  service_name             = module.compute.service_name
  expect_running_tasks     = var.desired_count > 0
  database_identifier      = module.database.identifier
  database_storage_gb      = module.database.allocated_storage_gb
}

module "github_oidc" {
  source = "../github-oidc"

  name                 = var.name
  repository           = var.github_repository
  github_environment   = var.github_environment
  repository_arn       = module.registry.repository_arn
  cluster_arn          = module.compute.cluster_arn
  service_arn          = module.compute.service_arn
  task_definition_arns = module.compute.task_definition_arns
  execution_role_arns  = module.compute.execution_role_arns
}
