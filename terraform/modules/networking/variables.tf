variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

variable "vpc_cidr" {
  description = "IPv4 range of the VPC. Each subnet gets one sixteenth of it."
  type        = string

  validation {
    condition = (
      can(cidrhost(var.vpc_cidr, 0)) &&
      try(tonumber(split("/", var.vpc_cidr)[1]) >= 16 && tonumber(split("/", var.vpc_cidr)[1]) <= 20, false)
    )
    error_message = "Use a valid IPv4 CIDR block between /16 and /20."
  }
}

variable "availability_zones" {
  description = "Zones to spread subnets across. The load balancer and RDS need at least two."
  type        = list(string)

  validation {
    condition = (
      length(var.availability_zones) >= 2 &&
      length(var.availability_zones) <= 4 &&
      length(distinct(var.availability_zones)) == length(var.availability_zones)
    )
    error_message = "Provide two to four different availability zones."
  }
}

variable "enable_nat_gateway" {
  description = "Create one NAT Gateway per zone, for outbound access from application subnets. Billed hourly, even when idle."
  type        = bool
}
