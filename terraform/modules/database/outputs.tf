output "host" {
  description = "Private DNS name of the database."
  value       = aws_db_instance.this.address
}

output "port" {
  description = "Port of the database."
  value       = aws_db_instance.this.port
}

output "database_name" {
  description = "Name of the application database."
  value       = aws_db_instance.this.db_name
}

output "owner_secret_arn" {
  description = "Secret with the owner's credentials. Give access to the migration task only."
  value       = aws_db_instance.this.master_user_secret[0].secret_arn
}

output "application_secret_arn" {
  description = "Secret with the API user's credentials."
  value       = aws_secretsmanager_secret.application.arn
}

output "identifier" {
  description = "Name of the RDS instance."
  value       = aws_db_instance.this.identifier
}

output "allocated_storage_gb" {
  description = "Disk size in GB."
  value       = aws_db_instance.this.allocated_storage
}
