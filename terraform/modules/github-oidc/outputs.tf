output "role_arn" {
  description = "Role for the deployment job. Save it as AWS_DEPLOY_ROLE_ARN in the GitHub Environment."
  value       = aws_iam_role.deploy.arn
}
