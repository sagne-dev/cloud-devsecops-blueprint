# Role that a GitHub Actions job assumes to deploy one environment, using a short-lived
# token instead of stored keys.

locals {
  issuer = "token.actions.githubusercontent.com"
}

# Created once per account by terraform/bootstrap.
data "aws_iam_openid_connect_provider" "github" {
  url = "https://${local.issuer}"
}

resource "aws_iam_role" "deploy" {
  name        = "${var.name}-deploy"
  description = "Deploys ${var.name} from GitHub Actions"

  # Exact matches only. A wildcard here could let other repositories or branches deploy.
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Federated = data.aws_iam_openid_connect_provider.github.arn }
      Action    = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "${local.issuer}:aud" = "sts.amazonaws.com"
          "${local.issuer}:sub" = "repo:${var.repository}:environment:${var.github_environment}"
          "${local.issuer}:ref" = "refs/heads/${var.branch}"
        }
      }
    }]
  })
}

resource "aws_iam_role_policy" "deploy" {
  name = "deploy"
  role = aws_iam_role.deploy.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "ActionsWithoutResourceLimits"
        Effect = "Allow"
        Action = ["ecr:GetAuthorizationToken", "ecs:DescribeTaskDefinition"]
        # AWS does not support limiting these.
        Resource = "*"
      },
      {
        Sid    = "PushImage"
        Effect = "Allow"
        Action = [
          "ecr:BatchCheckLayerAvailability",
          "ecr:BatchGetImage",
          "ecr:CompleteLayerUpload",
          "ecr:DescribeRepositories",
          "ecr:InitiateLayerUpload",
          "ecr:PutImage",
          "ecr:UploadLayerPart",
        ]
        Resource = var.repository_arn
      },
      {
        Sid      = "RegisterVersions"
        Effect   = "Allow"
        Action   = "ecs:RegisterTaskDefinition"
        Resource = [for arn in values(var.task_definition_arns) : "${arn}:*"]
      },
      {
        Sid       = "RunMigrations"
        Effect    = "Allow"
        Action    = "ecs:RunTask"
        Resource  = "${var.task_definition_arns["migrate"]}:*"
        Condition = { ArnEquals = { "ecs:cluster" = var.cluster_arn } }
      },
      {
        Sid       = "WatchMigrations"
        Effect    = "Allow"
        Action    = "ecs:DescribeTasks"
        Resource  = "*"
        Condition = { ArnEquals = { "ecs:cluster" = var.cluster_arn } }
      },
      {
        Sid      = "UpdateApi"
        Effect   = "Allow"
        Action   = ["ecs:DescribeServices", "ecs:UpdateService"]
        Resource = var.service_arn
      },
      {
        Sid       = "UseStartupRoles"
        Effect    = "Allow"
        Action    = "iam:PassRole"
        Resource  = var.execution_role_arns
        Condition = { StringEquals = { "iam:PassedToService" = "ecs-tasks.amazonaws.com" } }
      },
    ]
  })
}
