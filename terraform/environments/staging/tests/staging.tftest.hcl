# The AWS provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  source = "../../testing/aws"
}

variables {
  aws_account_id = "123456789012"
  owner          = "test"
  image_tag      = "0123456789012345678901234567890123456789"
  desired_count  = 1
  allowed_cidrs  = ["203.0.113.10/32"]
}

run "avoids_nat_gateway_cost" {
  assert {
    condition     = output.environment.migration_task.network.awsvpcConfiguration.assignPublicIp == "ENABLED"
    error_message = "Staging has no NAT Gateway, so its tasks need public addresses."
  }
}
