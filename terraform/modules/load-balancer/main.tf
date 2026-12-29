# Public on purpose: this is the only entrance. The security group limits who can connect.
# Accepted exception, see docs/security.md.
#trivy:ignore:AWS-0053:exp:2027-06-30
resource "aws_lb" "this" {
  name               = var.name
  load_balancer_type = "application"
  internal           = false
  subnets            = var.subnet_ids
  security_groups    = [var.security_group_id]

  drop_invalid_header_fields = true
  enable_deletion_protection = !var.disposable
}

resource "aws_lb_target_group" "this" {
  name        = var.name
  vpc_id      = var.vpc_id
  target_type = "ip" # Fargate tasks have their own addresses.
  protocol    = "HTTP"
  port        = var.application_port

  # Time for open requests to finish before an old task is stopped.
  deregistration_delay = 30

  # /health does not check the database, so an outage there does not make ECS
  # replace every task (ADR-005).
  health_check {
    path                = "/health"
    matcher             = "200"
    interval            = 15
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

# HTTPS when there is a certificate. Without one, the security module only accepts
# HTTP from narrow address ranges (ADR-006). Accepted exception, see docs/security.md.
#trivy:ignore:AWS-0054:exp:2027-06-30
resource "aws_lb_listener" "this" {
  load_balancer_arn = aws_lb.this.arn
  port              = var.certificate_arn == null ? 80 : 443
  protocol          = var.certificate_arn == null ? "HTTP" : "HTTPS"
  certificate_arn   = var.certificate_arn
  ssl_policy        = var.certificate_arn == null ? null : "ELBSecurityPolicy-TLS13-1-2-2021-06"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.this.arn
  }
}
