output "cluster_name" {
  description = "Cluster in which to run tasks."
  value       = aws_ecs_cluster.this.name
}

output "service_name" {
  description = "Service that runs the API."
  value       = aws_ecs_service.api.name
}

output "task_families" {
  description = "Task definition families: api and migrate."
  value       = { for key, task in aws_ecs_task_definition.this : key => task.family }
}

output "execution_role_arns" {
  description = "Roles that a deployment must be allowed to pass to ECS."
  value       = [for role in aws_iam_role.execution : role.arn]
}

output "log_group_name" {
  description = "Log group. Stream names start with api or migrate."
  value       = aws_cloudwatch_log_group.this.name
}

# --- For limiting what a deployment may change

output "cluster_arn" {
  description = "ARN of the cluster."
  value       = aws_ecs_cluster.this.arn
}

output "service_arn" {
  description = "ARN of the API service."
  value       = aws_ecs_service.api.arn
}

output "task_definition_arns" {
  description = "Task definitions without revision, by name: api and migrate."
  value       = { for key, task in aws_ecs_task_definition.this : key => task.arn_without_revision }
}
