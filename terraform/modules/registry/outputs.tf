output "repository_name" {
  description = "Name of the repository."
  value       = aws_ecr_repository.this.name
}

output "repository_arn" {
  description = "ARN, for limiting push and pull permissions to this repository."
  value       = aws_ecr_repository.this.arn
}

output "repository_url" {
  description = "Address to push images to and pull them from."
  value       = aws_ecr_repository.this.repository_url
}
