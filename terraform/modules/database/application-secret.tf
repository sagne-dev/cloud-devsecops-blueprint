# Credentials for the limited database user the API runs as. The migration step reads
# them to create that user, see docs/adr/ADR-009-database-access.md.

# An ephemeral value exists only while Terraform runs. It is not saved in the state or plan.
ephemeral "random_password" "application" {
  length  = 32
  special = false
}

resource "aws_secretsmanager_secret" "application" {
  name        = "${var.name}/database/application"
  description = "Database user of the API: read and write rows only"

  # Zero deletes at once, so a disposable environment can be recreated with the same name.
  recovery_window_in_days = var.disposable ? 0 : 30
}

resource "aws_secretsmanager_secret_version" "application" {
  secret_id = aws_secretsmanager_secret.application.id

  # Write-only: sent to AWS but never stored. Terraform cannot notice a new value,
  # so it writes one only when the version number changes.
  secret_string_wo = jsonencode({
    username = var.application_username
    password = ephemeral.random_password.application.result
  })
  secret_string_wo_version = var.application_password_version
}
