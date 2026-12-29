variable "name" {
  description = "Name of the load balancer, such as cloud-devsecops-staging."
  type        = string

  validation {
    condition     = length(var.name) <= 32
    error_message = "AWS limits load balancer names to 32 characters."
  }
}

variable "vpc_id" {
  description = "VPC of the application."
  type        = string
}

variable "subnet_ids" {
  description = "Public subnets, in at least two availability zones."
  type        = list(string)

  validation {
    condition     = length(var.subnet_ids) >= 2
    error_message = "A load balancer needs subnets in at least two availability zones."
  }
}

variable "security_group_id" {
  description = "Security group that limits which clients can connect."
  type        = string
}

variable "application_port" {
  description = "Port the API container listens on."
  type        = number
  default     = 3000
}

variable "certificate_arn" {
  description = "ACM certificate for HTTPS. Null means unencrypted HTTP, for restricted staging without a domain."
  type        = string
}

variable "disposable" {
  description = "Allow Terraform to delete the load balancer. Only for short-lived environments."
  type        = bool
}
