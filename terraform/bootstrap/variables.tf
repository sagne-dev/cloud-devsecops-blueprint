variable "project" {
  description = "Project name, used as the bucket name prefix and in tags."
  type        = string
  default     = "cloud-devsecops"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,30}[a-z0-9]$", var.project))
    error_message = "Use 3-32 lowercase letters, digits or hyphens, starting with a letter."
  }
}

variable "region" {
  description = "AWS region that stores the state."
  type        = string
  default     = "us-east-1"
}

variable "aws_account_id" {
  description = "The only AWS account this configuration may change."
  type        = string

  validation {
    condition     = can(regex("^[0-9]{12}$", var.aws_account_id))
    error_message = "An AWS account ID has exactly 12 digits."
  }
}

variable "owner" {
  description = "Value of the Owner tag."
  type        = string
}

variable "noncurrent_version_retention_days" {
  description = "How long replaced state versions stay recoverable."
  type        = number
  default     = 90

  validation {
    condition     = var.noncurrent_version_retention_days >= 30
    error_message = "Keep replaced state versions for at least 30 days."
  }
}

variable "budget_email" {
  description = "Address that receives spending warnings."
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.budget_email))
    error_message = "Enter one email address."
  }
}

variable "monthly_budget_usd" {
  description = "Monthly spending, before credits, that counts as too much."
  type        = number
  default     = 5

  validation {
    condition     = var.monthly_budget_usd > 0
    error_message = "The budget must be more than zero."
  }
}
