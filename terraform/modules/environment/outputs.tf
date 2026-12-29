output "load_balancer_dns_name" {
  description = "Public DNS name of the API."
  value       = module.load_balancer.dns_name
}

output "repository_url" {
  description = "Where to push images."
  value       = module.registry.repository_url
}

output "cluster_name" {
  description = "ECS cluster."
  value       = module.compute.cluster_name
}

output "service_name" {
  description = "ECS service of the API."
  value       = module.compute.service_name
}

output "migration_task" {
  description = "Settings for running the migration task with: aws ecs run-task."
  value = {
    family = module.compute.task_families["migrate"]
    network = {
      awsvpcConfiguration = {
        subnets        = var.private_tasks ? module.networking.application_subnet_ids : module.networking.public_subnet_ids
        securityGroups = [module.security.application_security_group_id]
        assignPublicIp = var.private_tasks ? "DISABLED" : "ENABLED"
      }
    }
  }
}

output "log_group_name" {
  description = "CloudWatch log group."
  value       = module.compute.log_group_name
}

output "deploy_role_arn" {
  description = "Role for GitHub Actions deployments."
  value       = module.github_oidc.role_arn
}
