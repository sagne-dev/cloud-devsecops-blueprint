output "load_balancer_security_group_id" {
  description = "Security group for the load balancer."
  value       = aws_security_group.load_balancer.id
}

output "application_security_group_id" {
  description = "Security group for ECS tasks."
  value       = aws_security_group.application.id
}

output "database_security_group_id" {
  description = "Security group for RDS."
  value       = aws_security_group.database.id
}
