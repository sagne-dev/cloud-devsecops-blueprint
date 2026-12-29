variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

variable "vpc_id" {
  description = "VPC that contains the security groups."
  type        = string
}

variable "application_port" {
  description = "Port the API container listens on."
  type        = number
  default     = 3000
}

variable "ingress_port" {
  description = "Load balancer port: 443 for HTTPS, or 80 for restricted staging without a domain."
  type        = number

  validation {
    condition     = contains([80, 443], var.ingress_port)
    error_message = "The load balancer port must be 80 or 443."
  }
}

variable "ingress_cidrs" {
  description = "IPv4 ranges allowed to reach the load balancer."
  type        = set(string)

  validation {
    condition     = length(var.ingress_cidrs) > 0 && alltrue([for cidr in var.ingress_cidrs : can(cidrhost(cidr, 0))])
    error_message = "Provide at least one valid IPv4 CIDR block."
  }

  # ADR-006: unencrypted staging traffic is only acceptable from known addresses.
  # Requiring /24 or narrower also stops the internet being allowed in two halves.
  validation {
    condition = var.ingress_port == 443 || alltrue([
      for cidr in var.ingress_cidrs : try(tonumber(split("/", cidr)[1]) >= 24, false)
    ])
    error_message = "Unencrypted HTTP is only allowed from ranges of /24 or narrower."
  }
}
