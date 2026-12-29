variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

# --- Image

variable "image" {
  description = "Image to run, identified by commit SHA or digest. Only used for the first deployment and for new task definitions: see ADR-010."
  type        = string

  validation {
    condition     = can(regex("(:[0-9a-f]{40}|@sha256:[0-9a-f]{64})$", var.image))
    error_message = "Use a full commit SHA as the tag, or a digest. Tags such as latest can change."
  }
}

variable "repository_arn" {
  description = "Registry repository that tasks may pull from."
  type        = string
}

# --- Size

variable "cpu" {
  description = "CPU units per task. 1024 is one virtual CPU."
  type        = number
  default     = 256
}

variable "memory" {
  description = "Memory per task in MB. AWS allows only certain combinations with cpu."
  type        = number
  default     = 512
}

variable "desired_count" {
  description = "Number of API tasks. Start a new environment with 0, until the image is pushed and migrations have run."
  type        = number

  validation {
    condition     = var.desired_count >= 0
    error_message = "The number of tasks cannot be negative."
  }
}

# --- Network

variable "subnet_ids" {
  description = "Subnets for the tasks."
  type        = list(string)
}

variable "assign_public_ip" {
  description = "Give tasks a public address. Needed in public subnets without a NAT Gateway (ADR-006)."
  type        = bool
}

variable "security_group_id" {
  description = "Security group that accepts the load balancer only."
  type        = string
}

variable "target_group_arn" {
  description = "Load balancer target group for the API."
  type        = string
}

variable "application_port" {
  description = "Port the API container listens on."
  type        = number
  default     = 3000
}

# --- Database

variable "database" {
  description = "Address of the database."
  type = object({
    host = string
    port = number
    name = string
  })
}

variable "application_secret_arn" {
  description = "Secret with the limited database user's credentials."
  type        = string
}

variable "owner_secret_arn" {
  description = "Secret with the database owner's credentials. Only the migration task can read it."
  type        = string
}

# --- Logs

variable "log_retention_days" {
  description = "Days to keep logs. CloudWatch accepts only certain values, such as 7, 14, 30 or 90."
  type        = number
}
