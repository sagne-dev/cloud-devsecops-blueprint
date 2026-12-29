output "vpc_id" {
  description = "ID of the VPC."
  value       = aws_vpc.this.id
}

output "public_subnet_ids" {
  description = "Subnets with a route to the internet."
  value       = [for zone in var.availability_zones : aws_subnet.public[zone].id]

  # Whatever uses the subnets is created after the internet route, and deleted before it.
  depends_on = [aws_route.public_internet, aws_route_table_association.public]
}

output "application_subnet_ids" {
  description = "Private subnets for ECS tasks. They have outbound access only when the NAT Gateway is enabled."
  value       = [for zone in var.availability_zones : aws_subnet.application[zone].id]

  depends_on = [aws_route.application_nat, aws_route_table_association.application]
}

output "database_subnet_ids" {
  description = "Private subnets for RDS, with no internet route."
  value       = [for zone in var.availability_zones : aws_subnet.database[zone].id]
}
