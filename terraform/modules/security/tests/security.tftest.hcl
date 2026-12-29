# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {}

variables {
  name          = "test"
  vpc_id        = "vpc-00000000000000000"
  ingress_port  = 80
  ingress_cidrs = ["203.0.113.10/32"]
}

run "only_expected_paths_are_open" {
  assert {
    condition = (
      aws_vpc_security_group_ingress_rule.database_from_application.referenced_security_group_id == aws_security_group.application.id &&
      aws_vpc_security_group_ingress_rule.database_from_application.cidr_ipv4 == null
    )
    error_message = "Only the application may reach the database."
  }

  assert {
    condition = (
      aws_vpc_security_group_ingress_rule.application_from_load_balancer.referenced_security_group_id == aws_security_group.load_balancer.id &&
      aws_vpc_security_group_ingress_rule.application_from_load_balancer.cidr_ipv4 == null
    )
    error_message = "Only the load balancer may reach the application."
  }

  assert {
    condition     = join(",", keys(aws_vpc_security_group_ingress_rule.load_balancer_clients)) == "203.0.113.10/32"
    error_message = "Only the listed clients may reach the load balancer."
  }
}

run "allows_public_https" {
  command = plan

  variables {
    ingress_port  = 443
    ingress_cidrs = ["0.0.0.0/0"]
  }
}

run "rejects_public_http" {
  command = plan

  variables {
    ingress_cidrs = ["0.0.0.0/0"]
  }

  expect_failures = [var.ingress_cidrs]
}

run "rejects_public_http_split_in_two" {
  command = plan

  variables {
    ingress_cidrs = ["0.0.0.0/1", "128.0.0.0/1"]
  }

  expect_failures = [var.ingress_cidrs]
}

run "rejects_unexpected_port" {
  command = plan

  variables {
    ingress_port = 8080
  }

  expect_failures = [var.ingress_port]
}
