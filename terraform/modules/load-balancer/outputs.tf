output "dns_name" {
  description = "Public DNS name of the load balancer."
  value       = aws_lb.this.dns_name
}

output "target_group_arn" {
  description = "Target group in which ECS registers its tasks."
  value       = aws_lb_target_group.this.arn

  # ECS rejects a target group that no listener uses yet.
  depends_on = [aws_lb_listener.this]
}

output "port" {
  description = "Port that clients connect to."
  value       = aws_lb_listener.this.port
}
