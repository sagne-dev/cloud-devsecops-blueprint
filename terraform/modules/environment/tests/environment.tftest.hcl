# The AWS provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  source = "../../testing/aws"
}

variables {
  name                  = "test"
  vpc_cidr              = "10.0.0.0/16"
  availability_zones    = ["us-east-1a", "us-east-1b"]
  private_tasks         = true
  certificate_arn       = "arn:aws:acm:us-east-1:000000000000:certificate/test"
  ingress_cidrs         = ["0.0.0.0/0"]
  image_tag             = "0123456789012345678901234567890123456789"
  desired_count         = 2
  log_retention_days    = 30
  alert_email           = "alerts@example.com"
  multi_az_database     = true
  backup_retention_days = 14
  disposable            = false
  github_repository     = "owner@1/repository@2"
  github_environment    = "test"
}

run "private_https_environment" {
  assert {
    condition     = output.migration_task.network.awsvpcConfiguration.subnets == module.networking.application_subnet_ids
    error_message = "Tasks must run in the private application subnets."
  }

  assert {
    condition     = output.migration_task.network.awsvpcConfiguration.assignPublicIp == "DISABLED"
    error_message = "Private tasks must not get public addresses."
  }

  assert {
    condition     = local.ingress_port == 443 && module.load_balancer.port == 443
    error_message = "The security group and the load balancer must both use HTTPS."
  }
}

run "public_task_http_environment" {
  variables {
    private_tasks   = false
    certificate_arn = null
    ingress_cidrs   = ["203.0.113.10/32"]
    disposable      = true
  }

  assert {
    condition = (
      output.migration_task.network.awsvpcConfiguration.subnets == module.networking.public_subnet_ids &&
      output.migration_task.network.awsvpcConfiguration.assignPublicIp == "ENABLED"
    )
    error_message = "Without NAT, tasks need public subnets and addresses to start."
  }

  assert {
    condition     = local.ingress_port == 80 && module.load_balancer.port == 80
    error_message = "The security group and the load balancer must use the same port."
  }
}

run "rejects_latest_tag" {
  command = plan

  variables {
    image_tag = "latest"
  }

  expect_failures = [var.image_tag]
}
