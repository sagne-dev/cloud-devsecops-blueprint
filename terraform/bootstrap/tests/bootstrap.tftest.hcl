# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {}

variables {
  aws_account_id = "123456789012"
  owner          = "test"
}

run "state_is_protected" {
  assert {
    condition     = aws_s3_bucket.state.bucket == "cloud-devsecops-tfstate-123456789012"
    error_message = "The bucket name must include the account ID."
  }

  assert {
    condition     = aws_s3_bucket_versioning.state.versioning_configuration[0].status == "Enabled"
    error_message = "Versioning is required to recover state."
  }

  assert {
    condition = alltrue([
      aws_s3_bucket_public_access_block.state.block_public_acls,
      aws_s3_bucket_public_access_block.state.block_public_policy,
      aws_s3_bucket_public_access_block.state.ignore_public_acls,
      aws_s3_bucket_public_access_block.state.restrict_public_buckets,
    ])
    error_message = "All public access must be blocked."
  }

  assert {
    condition     = jsondecode(aws_s3_bucket_policy.state.policy).Statement[0].Effect == "Deny"
    error_message = "Unencrypted requests must be denied."
  }
}

run "github_tokens_are_meant_for_aws" {
  assert {
    condition     = join(",", aws_iam_openid_connect_provider.github.client_id_list) == "sts.amazonaws.com"
    error_message = "Only tokens issued for AWS may be accepted."
  }
}

run "rejects_invalid_account_id" {
  command = plan

  variables {
    aws_account_id = "1234"
  }

  expect_failures = [var.aws_account_id]
}

run "rejects_short_retention" {
  command = plan

  variables {
    noncurrent_version_retention_days = 1
  }

  expect_failures = [var.noncurrent_version_retention_days]
}
