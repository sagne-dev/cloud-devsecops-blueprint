# The AWS provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  source = "../../testing/aws"
}

variables {
  aws_account_id  = "123456789012"
  owner           = "test"
  image_tag       = "0123456789012345678901234567890123456789"
  desired_count   = 2
  certificate_arn = "arn:aws:acm:us-east-1:123456789012:certificate/test"
  alert_email     = "alerts@example.com"
}

run "keeps_tasks_private" {
  assert {
    condition     = output.environment.migration_task.network.awsvpcConfiguration.assignPublicIp == "DISABLED"
    error_message = "Production tasks must not have public addresses."
  }
}

run "requires_https" {
  command = plan

  variables {
    certificate_arn = ""
  }

  expect_failures = [var.certificate_arn]
}

run "rejects_single_task" {
  command = plan

  variables {
    desired_count = 1
  }

  expect_failures = [var.desired_count]
}
