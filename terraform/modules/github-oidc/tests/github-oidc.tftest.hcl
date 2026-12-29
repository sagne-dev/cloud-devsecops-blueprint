# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {}

variables {
  name               = "test"
  repository         = "owner@1/repository@2"
  github_environment = "staging"
  repository_arn     = "arn:aws:ecr:us-east-1:000000000000:repository/test"
  cluster_arn        = "arn:aws:ecs:us-east-1:000000000000:cluster/test"
  service_arn        = "arn:aws:ecs:us-east-1:000000000000:service/test/api"
  task_definition_arns = {
    api     = "arn:aws:ecs:us-east-1:000000000000:task-definition/test-api"
    migrate = "arn:aws:ecs:us-east-1:000000000000:task-definition/test-migrate"
  }
  execution_role_arns = ["arn:aws:iam::000000000000:role/test-api-execution"]
}

run "trusts_only_one_repository_environment_and_branch" {
  assert {
    condition = jsondecode(aws_iam_role.deploy.assume_role_policy).Statement[0].Condition == {
      StringEquals = {
        "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
        "token.actions.githubusercontent.com:sub" = "repo:owner@1/repository@2:environment:staging"
        "token.actions.githubusercontent.com:ref" = "refs/heads/main"
      }
    }
    error_message = "The role must require the exact repository, environment and branch."
  }
}

run "permissions_are_limited" {
  assert {
    condition = join(",", [
      for statement in jsondecode(aws_iam_role_policy.deploy.policy).Statement : statement.Sid
      if statement.Resource == "*" && !can(statement.Condition)
    ]) == "ActionsWithoutResourceLimits"
    error_message = "Only actions that AWS cannot limit may apply to every resource."
  }

  assert {
    condition     = !can(regex("\"[a-z]+:\\*\"", aws_iam_role_policy.deploy.policy))
    error_message = "Actions must be listed one by one."
  }

  assert {
    condition     = !strcontains(aws_iam_role_policy.deploy.policy, "secretsmanager")
    error_message = "Deployments must not read secrets directly."
  }
}

run "rejects_repository_without_ids" {
  command = plan

  variables {
    repository = "owner/repository"
  }

  expect_failures = [var.repository]
}

run "rejects_wildcard_environment" {
  command = plan

  variables {
    github_environment = "*"
  }

  expect_failures = [var.github_environment]
}
