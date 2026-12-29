# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  mock_data "aws_region" {
    defaults = {
      region = "us-east-1"
    }
  }
}

variables {
  name               = "test"
  vpc_cidr           = "10.0.0.0/16"
  availability_zones = ["us-east-1a", "us-east-1b"]
  enable_nat_gateway = false
}

run "without_nat" {
  assert {
    condition     = length(aws_nat_gateway.this) == 0 && length(aws_eip.nat) == 0
    error_message = "No billable NAT resources may exist when NAT is disabled."
  }

  assert {
    condition     = length(aws_route.application_nat) == 0
    error_message = "Application subnets must have no internet route without NAT."
  }

  assert {
    condition     = alltrue([for subnet in aws_subnet.public : !subnet.map_public_ip_on_launch])
    error_message = "Public IPs must never be assigned automatically."
  }

  assert {
    condition = length(distinct(concat(
      [for subnet in aws_subnet.public : subnet.cidr_block],
      [for subnet in aws_subnet.application : subnet.cidr_block],
      [for subnet in aws_subnet.database : subnet.cidr_block],
    ))) == 6
    error_message = "Every subnet needs its own address range."
  }

  assert {
    condition = alltrue([
      for association in aws_route_table_association.database :
      association.route_table_id == aws_route_table.database.id
    ])
    error_message = "Database subnets must use the route table without an internet route."
  }

  assert {
    condition = (
      aws_route_table.database.id != aws_route_table.public.id &&
      aws_route.public_internet.route_table_id == aws_route_table.public.id
    )
    error_message = "The internet route must belong to the public route table only."
  }
}

run "with_nat" {
  variables {
    enable_nat_gateway = true
  }

  assert {
    condition     = length(aws_nat_gateway.this) == 2 && length(aws_route.application_nat) == 2
    error_message = "Each zone needs its own NAT Gateway and route."
  }
}

run "adding_a_zone_keeps_existing_ranges" {
  command = plan

  variables {
    availability_zones = ["us-east-1a", "us-east-1b", "us-east-1c"]
  }

  assert {
    condition = (
      aws_subnet.public["us-east-1b"].cidr_block == "10.0.16.0/20" &&
      aws_subnet.application["us-east-1a"].cidr_block == "10.0.64.0/20" &&
      aws_subnet.database["us-east-1a"].cidr_block == "10.0.128.0/20"
    )
    error_message = "Subnet ranges must not depend on the number of zones."
  }
}

run "rejects_single_zone" {
  command = plan

  variables {
    availability_zones = ["us-east-1a"]
  }

  expect_failures = [var.availability_zones]
}

run "rejects_small_vpc" {
  command = plan

  variables {
    vpc_cidr = "10.0.0.0/24"
  }

  expect_failures = [var.vpc_cidr]
}
