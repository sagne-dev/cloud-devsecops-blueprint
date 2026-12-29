# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  # The provider checks the format of ARNs, even in tests.
  mock_resource "aws_lb" {
    defaults = { arn = "arn:aws:elasticloadbalancing:us-east-1:000000000000:loadbalancer/app/test/0" }
  }
  mock_resource "aws_lb_target_group" {
    defaults = { arn = "arn:aws:elasticloadbalancing:us-east-1:000000000000:targetgroup/test/0" }
  }
}

variables {
  name              = "test"
  vpc_id            = "vpc-00000000000000000"
  subnet_ids        = ["subnet-00000000000000001", "subnet-00000000000000002"]
  security_group_id = "sg-00000000000000000"
  certificate_arn   = "arn:aws:acm:us-east-1:000000000000:certificate/test"
  disposable        = false
}

run "uses_https_with_a_certificate" {
  assert {
    condition = (
      aws_lb_listener.this.port == 443 &&
      aws_lb_listener.this.protocol == "HTTPS" &&
      startswith(aws_lb_listener.this.ssl_policy, "ELBSecurityPolicy-TLS13-1-2-")
    )
    error_message = "With a certificate, only HTTPS with TLS 1.2 or newer is allowed."
  }

  assert {
    condition     = aws_lb.this.enable_deletion_protection && aws_lb.this.drop_invalid_header_fields
    error_message = "A permanent load balancer must be protected and drop malformed headers."
  }
}

run "checks_the_process_not_the_database" {
  assert {
    condition     = aws_lb_target_group.this.health_check[0].path == "/health" && aws_lb_target_group.this.target_type == "ip"
    error_message = "Health checks must use /health, and Fargate needs ip targets."
  }
}

run "uses_http_without_a_certificate" {
  variables {
    certificate_arn = null
    disposable      = true
  }

  assert {
    condition     = aws_lb_listener.this.port == 80 && aws_lb_listener.this.protocol == "HTTP"
    error_message = "Without a certificate, the listener must use HTTP on port 80."
  }

  assert {
    condition     = !aws_lb.this.enable_deletion_protection
    error_message = "A disposable load balancer must be removable."
  }
}

run "rejects_single_subnet" {
  command = plan

  variables {
    subnet_ids = ["subnet-00000000000000001"]
  }

  expect_failures = [var.subnet_ids]
}
