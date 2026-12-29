variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

# --- Network

variable "vpc_cidr" {
  description = "IPv4 range of the environment's network."
  type        = string
}

variable "availability_zones" {
  description = "Zones to spread resources across."
  type        = list(string)
}

variable "private_tasks" {
  description = "Run tasks in private subnets behind NAT Gateways, which are billed hourly. Otherwise tasks get public addresses, protected by their security group."
  type        = bool
}

variable "certificate_arn" {
  description = "ACM certificate for HTTPS. Null means HTTP, which is only allowed from narrow address ranges."
  type        = string
}

variable "ingress_cidrs" {
  description = "IPv4 ranges allowed to reach the load balancer."
  type        = set(string)
}

# --- Application

variable "image_tag" {
  description = "Commit SHA of the image in this environment's registry. See ADR-010."
  type        = string

  # Checked here too, because the full image address is unknown until the registry exists.
  validation {
    condition     = can(regex("^[0-9a-f]{40}$", var.image_tag))
    error_message = "Use the full 40-character commit SHA."
  }
}

variable "desired_count" {
  description = "Number of API tasks. Start a new environment with 0 (ADR-010)."
  type        = number
}

variable "log_retention_days" {
  description = "Days to keep logs."
  type        = number
}

variable "alert_email" {
  description = "Address that receives alarms, or null."
  type        = string
}

# --- Data

variable "multi_az_database" {
  description = "Keep a standby database in a second zone. Roughly doubles the cost."
  type        = bool
}

variable "backup_retention_days" {
  description = "Days of automatic database backups."
  type        = number
}

variable "disposable" {
  description = "Allow Terraform to delete everything permanently, including data, images and backups."
  type        = bool
}

# --- Deployment

variable "github_repository" {
  description = "Repository that may deploy, as owner@owner-id/name@repository-id."
  type        = string
}

variable "github_environment" {
  description = "GitHub Environment that may deploy."
  type        = string
}
