# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  # The provider checks the format of ARNs, even in tests.
  mock_resource "aws_iam_role" {
    defaults = { arn = "arn:aws:iam::000000000000:role/test" }
  }
}

variables {
  name                   = "test"
  image                  = "registry.example/test:0123456789012345678901234567890123456789"
  repository_arn         = "arn:aws:ecr:us-east-1:000000000000:repository/test"
  desired_count          = 1
  subnet_ids             = ["subnet-00000000000000001"]
  assign_public_ip       = false
  security_group_id      = "sg-00000000000000000"
  target_group_arn       = "arn:aws:elasticloadbalancing:us-east-1:000000000000:targetgroup/test/0"
  database               = { host = "db.internal", port = 5432, name = "app" }
  application_secret_arn = "arn:aws:secretsmanager:us-east-1:000000000000:secret:application"
  owner_secret_arn       = "arn:aws:secretsmanager:us-east-1:000000000000:secret:owner"
  log_retention_days     = 7
}

run "failed_deployments_roll_back" {
  assert {
    condition = (
      aws_ecs_service.api.deployment_circuit_breaker[0].enable &&
      aws_ecs_service.api.deployment_circuit_breaker[0].rollback &&
      aws_ecs_service.api.deployment_minimum_healthy_percent == 100
    )
    error_message = "Deployments must keep old tasks running and roll back on failure."
  }
}

run "only_migrations_can_use_the_owner" {
  assert {
    condition = (
      !strcontains(aws_iam_role_policy.execution["api"].policy, "secret:owner") &&
      !strcontains(aws_ecs_task_definition.this["api"].container_definitions, "secret:owner")
    )
    error_message = "The API must not have access to the owner's credentials."
  }

  assert {
    condition = (
      strcontains(aws_iam_role_policy.execution["migrate"].policy, "secret:owner") &&
      strcontains(aws_iam_role_policy.execution["migrate"].policy, "secret:application")
    )
    error_message = "The migration task needs both secrets."
  }
}

run "containers_are_restricted" {
  assert {
    condition = alltrue([
      for task in aws_ecs_task_definition.this : alltrue([
        for container in jsondecode(task.container_definitions) :
        container.readonlyRootFilesystem &&
        container.user == "65532:65532" &&
        join(",", container.linuxParameters.capabilities.drop) == "ALL"
      ])
    ])
    error_message = "Containers must be non-root and read-only, without Linux capabilities."
  }

  assert {
    condition     = alltrue([for task in aws_ecs_task_definition.this : task.task_role_arn == null])
    error_message = "The application must not receive AWS credentials."
  }

  assert {
    condition = alltrue([
      for task in aws_ecs_task_definition.this : alltrue([
        for variable in jsondecode(task.container_definitions)[0].environment :
        variable.value == "verify-full" if variable.name == "DB_SSL_MODE"
      ])
    ])
    error_message = "Database connections must verify the server."
  }

  assert {
    condition = alltrue([
      for task in aws_ecs_task_definition.this :
      !anytrue([for variable in jsondecode(task.container_definitions)[0].environment : strcontains(variable.name, "PASSWORD")])
    ])
    error_message = "Passwords must come from Secrets Manager, not plain environment variables."
  }
}

run "rejects_latest_tag" {
  command = plan

  variables {
    image = "registry.example/test:latest"
  }

  expect_failures = [var.image]
}
