variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

variable "alert_email" {
  description = "Address that receives alarms. Null means that alarms are only visible in CloudWatch."
  type        = string

  validation {
    condition     = var.alert_email == null || can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.alert_email))
    error_message = "Enter one email address, or null."
  }
}

# --- What to watch

variable "load_balancer_arn_suffix" {
  description = "Last part of the load balancer's ARN, which CloudWatch uses to identify it."
  type        = string
}

variable "target_group_arn_suffix" {
  description = "Last part of the target group's ARN."
  type        = string
}

variable "cluster_name" {
  description = "ECS cluster."
  type        = string
}

variable "service_name" {
  description = "ECS service of the API."
  type        = string
}

variable "expect_running_tasks" {
  description = "Whether the environment should have API tasks. If not, having none sends no alert."
  type        = bool
}

variable "database_identifier" {
  description = "RDS instance."
  type        = string
}

variable "database_storage_gb" {
  description = "Disk size of the database in GB."
  type        = number
}
