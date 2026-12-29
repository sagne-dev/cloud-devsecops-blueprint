# Traffic flows one way: allowed clients -> load balancer -> application -> database.
# Rules refer to security groups instead of addresses, so they follow the resources.

# --- Load balancer

resource "aws_security_group" "load_balancer" {
  name        = "${var.name}-load-balancer"
  description = "Load balancer: accepts allowed clients"
  vpc_id      = var.vpc_id

  tags = { Name = "${var.name}-load-balancer" }
}

resource "aws_vpc_security_group_ingress_rule" "load_balancer_clients" {
  for_each = var.ingress_cidrs

  security_group_id = aws_security_group.load_balancer.id
  description       = "Allowed clients"
  cidr_ipv4         = each.value
  ip_protocol       = "tcp"
  from_port         = var.ingress_port
  to_port           = var.ingress_port
}

resource "aws_vpc_security_group_egress_rule" "load_balancer_to_application" {
  security_group_id            = aws_security_group.load_balancer.id
  description                  = "Requests and health checks to the application"
  referenced_security_group_id = aws_security_group.application.id
  ip_protocol                  = "tcp"
  from_port                    = var.application_port
  to_port                      = var.application_port
}

# --- Application

resource "aws_security_group" "application" {
  name        = "${var.name}-application"
  description = "ECS tasks: accept the load balancer only"
  vpc_id      = var.vpc_id

  tags = { Name = "${var.name}-application" }
}

resource "aws_vpc_security_group_ingress_rule" "application_from_load_balancer" {
  security_group_id            = aws_security_group.application.id
  description                  = "Load balancer"
  referenced_security_group_id = aws_security_group.load_balancer.id
  ip_protocol                  = "tcp"
  from_port                    = var.application_port
  to_port                      = var.application_port
}

resource "aws_vpc_security_group_egress_rule" "application_to_database" {
  security_group_id            = aws_security_group.application.id
  description                  = "PostgreSQL"
  referenced_security_group_id = aws_security_group.database.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

# ECR, Secrets Manager and CloudWatch have public endpoints without fixed addresses.
# Accepted exception, see docs/security.md.
#trivy:ignore:AWS-0104:exp:2027-06-30
resource "aws_vpc_security_group_egress_rule" "application_to_aws_apis" {
  security_group_id = aws_security_group.application.id
  description       = "AWS APIs over HTTPS"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
}

# --- Database: no outbound rules, so it cannot start connections

resource "aws_security_group" "database" {
  name        = "${var.name}-database"
  description = "PostgreSQL: accepts the application only"
  vpc_id      = var.vpc_id

  tags = { Name = "${var.name}-database" }
}

resource "aws_vpc_security_group_ingress_rule" "database_from_application" {
  security_group_id            = aws_security_group.database.id
  description                  = "Application"
  referenced_security_group_id = aws_security_group.application.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}
