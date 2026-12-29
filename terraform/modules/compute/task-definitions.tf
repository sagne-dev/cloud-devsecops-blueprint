# The API and the migration step use the same image. Only the command, the database
# user and the readable secrets differ (ADR-009).

locals {
  # Selects one field of a JSON secret. ECS reads it when a task starts.
  application_credentials = {
    username = "${var.application_secret_arn}:username::"
    password = "${var.application_secret_arn}:password::"
  }

  tasks = {
    api = {
      secret_arns = [var.application_secret_arn]
      secrets = {
        DB_USER     = local.application_credentials.username
        DB_PASSWORD = local.application_credentials.password
      }
      container = {
        command      = ["dist/server.js"]
        portMappings = [{ containerPort = var.application_port, protocol = "tcp" }]
        # ECS ignores the HEALTHCHECK in the Dockerfile, so it is repeated here.
        healthCheck = {
          command     = ["CMD", "/nodejs/bin/node", "dist/healthcheck.js"]
          interval    = 10
          timeout     = 3
          retries     = 3
          startPeriod = 10
        }
      }
    }

    # Started by hand or by a deployment, never as a service.
    migrate = {
      secret_arns = [var.owner_secret_arn, var.application_secret_arn]
      secrets = {
        DB_USER         = "${var.owner_secret_arn}:username::"
        DB_PASSWORD     = "${var.owner_secret_arn}:password::"
        APP_DB_USER     = local.application_credentials.username
        APP_DB_PASSWORD = local.application_credentials.password
      }
      container = {
        command = ["dist/database/migrate.js"]
      }
    }
  }

  environment = {
    PORT           = tostring(var.application_port)
    DB_HOST        = var.database.host
    DB_PORT        = tostring(var.database.port)
    DB_NAME        = var.database.name
    DB_SSL_MODE    = "verify-full"
    DB_SSL_CA_PATH = "/app/certs/rds-global-bundle.pem" # Part of the image.
  }
}

resource "aws_ecs_task_definition" "this" {
  for_each = local.tasks

  family                   = "${var.name}-${each.key}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.cpu
  memory                   = var.memory
  execution_role_arn       = aws_iam_role.execution[each.key].arn
  # No task role: the application calls no AWS APIs, so it gets no AWS credentials.

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }

  container_definitions = jsonencode([merge(each.value.container, {
    name        = each.key
    image       = var.image
    essential   = true
    environment = [for name, value in local.environment : { name = name, value = value }]
    secrets     = [for name, source in each.value.secrets : { name = name, valueFrom = source }]

    user                   = "65532:65532"
    readonlyRootFilesystem = true
    linuxParameters        = { capabilities = { drop = ["ALL"] } }
    # Longer than the 20 seconds the API allows itself to shut down.
    stopTimeout = 30

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.this.name
        awslogs-region        = data.aws_region.current.region
        awslogs-stream-prefix = each.key
      }
    }
  })])
}

data "aws_region" "current" {}
