# Shared by tests that combine several modules. The provider checks the format of ARNs,
# so random mock values are not enough.

mock_resource "aws_iam_role" {
  defaults = { arn = "arn:aws:iam::000000000000:role/mock" }
}

mock_resource "aws_lb" {
  defaults = { arn = "arn:aws:elasticloadbalancing:us-east-1:000000000000:loadbalancer/app/mock/0" }
}

mock_resource "aws_lb_target_group" {
  defaults = { arn = "arn:aws:elasticloadbalancing:us-east-1:000000000000:targetgroup/mock/0" }
}

mock_resource "aws_db_instance" {
  defaults = {
    port = 5432
    master_user_secret = [{
      kms_key_id    = "mock"
      secret_arn    = "arn:aws:secretsmanager:us-east-1:000000000000:secret:owner"
      secret_status = "active"
    }]
  }
}

mock_resource "aws_sns_topic" {
  defaults = { arn = "arn:aws:sns:us-east-1:000000000000:mock" }
}
