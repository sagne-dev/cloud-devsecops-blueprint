# The AWS provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  mock_resource "aws_db_instance" {
    defaults = {
      master_user_secret = [{
        kms_key_id    = "mock"
        secret_arn    = "arn:aws:secretsmanager:us-east-1:000000000000:secret:owner"
        secret_status = "active"
      }]
    }
  }
}

variables {
  name                  = "test"
  subnet_ids            = ["subnet-00000000000000001", "subnet-00000000000000002"]
  security_group_id     = "sg-00000000000000000"
  multi_az              = false
  backup_retention_days = 7
  disposable            = false
}

run "database_is_private_and_encrypted" {
  assert {
    condition     = !aws_db_instance.this.publicly_accessible
    error_message = "The database must not have a public address."
  }

  assert {
    condition     = join(",", aws_db_instance.this.vpc_security_group_ids) == var.security_group_id
    error_message = "Only the given security group may control access."
  }

  assert {
    condition     = aws_db_instance.this.storage_encrypted
    error_message = "Storage must be encrypted."
  }

  assert {
    condition     = one([for p in aws_db_parameter_group.this.parameter : p.value if p.name == "rds.force_ssl"]) == "1"
    error_message = "Connections without TLS must be refused."
  }
}

run "passwords_stay_out_of_state" {
  assert {
    condition     = aws_db_instance.this.manage_master_user_password && aws_db_instance.this.password == null
    error_message = "AWS must manage the owner's password."
  }

  assert {
    condition     = aws_secretsmanager_secret_version.application.secret_string_wo == null && aws_secretsmanager_secret_version.application.secret_string_wo_version == 1
    error_message = "The application password must be written through the write-only field."
  }
}

run "permanent_database_is_protected" {
  assert {
    condition = (
      aws_db_instance.this.deletion_protection &&
      !aws_db_instance.this.skip_final_snapshot &&
      aws_db_instance.this.final_snapshot_identifier == "test-final" &&
      !aws_db_instance.this.delete_automated_backups &&
      aws_secretsmanager_secret.application.recovery_window_in_days == 30
    )
    error_message = "A permanent database must be protected, and recoverable after deletion."
  }
}

run "disposable_database_can_be_removed" {
  variables {
    disposable            = true
    backup_retention_days = 1
  }

  assert {
    condition = (
      !aws_db_instance.this.deletion_protection &&
      aws_db_instance.this.skip_final_snapshot &&
      aws_secretsmanager_secret.application.recovery_window_in_days == 0
    )
    error_message = "A disposable database must leave nothing behind that costs money."
  }
}

run "rejects_disabled_backups" {
  command = plan

  variables {
    disposable            = true
    backup_retention_days = 0
  }

  expect_failures = [var.backup_retention_days]
}

run "rejects_short_backups_for_permanent_database" {
  command = plan

  variables {
    backup_retention_days = 1
  }

  expect_failures = [var.backup_retention_days]
}

run "rejects_owner_as_application_user" {
  command = plan

  variables {
    application_username = "app_owner"
  }

  expect_failures = [var.application_username]
}

run "rejects_single_subnet" {
  command = plan

  variables {
    subnet_ids = ["subnet-00000000000000001"]
  }

  expect_failures = [var.subnet_ids]
}
