resource "aws_ecs_cluster" "this" {
  name = var.name

  # Extra metrics that are billed separately.
  setting {
    name  = "containerInsights"
    value = "disabled"
  }
}

resource "aws_cloudwatch_log_group" "this" {
  name              = "/ecs/${var.name}"
  retention_in_days = var.log_retention_days
}

resource "aws_ecs_service" "api" {
  name            = "api"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.this["api"].arn
  launch_type     = "FARGATE"
  desired_count   = var.desired_count

  # Start new tasks before stopping old ones.
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  # If new tasks keep failing, return to the last deployment that completed.
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  # Ignore load balancer health checks while a new task starts.
  health_check_grace_period_seconds = 30

  network_configuration {
    subnets          = var.subnet_ids
    security_groups  = [var.security_group_id]
    assign_public_ip = var.assign_public_ip
  }

  load_balancer {
    target_group_arn = var.target_group_arn
    container_name   = "api"
    container_port   = var.application_port
  }

  lifecycle {
    # Deployments change the running version. Without this, the next apply would
    # silently put back the version Terraform knows about.
    ignore_changes = [task_definition]
  }

  # Tasks cannot start before their role may pull the image and read the secrets.
  depends_on = [aws_iam_role_policy.execution]
}
