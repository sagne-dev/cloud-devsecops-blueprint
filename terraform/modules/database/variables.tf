variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

variable "subnet_ids" {
  description = "Private database subnets, in at least two availability zones."
  type        = list(string)

  validation {
    condition     = length(var.subnet_ids) >= 2
    error_message = "RDS needs subnets in at least two availability zones."
  }
}

variable "security_group_id" {
  description = "Security group that accepts the application only."
  type        = string
}

variable "postgres_major_version" {
  description = "PostgreSQL major version. Keep it equal to compose.yaml. AWS chooses the minor version."
  type        = string
  default     = "17"
}

variable "instance_class" {
  description = "Size of the database server. Billed for every hour it runs."
  type        = string
  default     = "db.t4g.micro"
}

variable "allocated_storage_gb" {
  description = "Disk size in GB. It can grow later, but never shrink."
  type        = number
  default     = 20

  validation {
    condition     = var.allocated_storage_gb >= 20
    error_message = "RDS requires at least 20 GB of gp3 storage."
  }
}

variable "multi_az" {
  description = "Keep a standby in a second zone. Roughly doubles the cost."
  type        = bool
}

variable "backup_retention_days" {
  description = "Days of automatic backups, which also allow restoring to a point in time."
  type        = number

  validation {
    condition     = var.backup_retention_days >= 1 && var.backup_retention_days <= 35
    error_message = "Keep backups for 1 to 35 days. Zero would turn them off."
  }

  validation {
    condition     = var.disposable || var.backup_retention_days >= 7
    error_message = "Keep at least 7 days of backups unless the database is disposable."
  }
}

variable "disposable" {
  description = "Allow deleting the database, its backups and its secret permanently, without a final snapshot. Only for environments that hold nothing of value."
  type        = bool
}

variable "database_name" {
  description = "Name of the application database."
  type        = string
  default     = "app"
}

variable "owner_username" {
  description = "Owner of the database. Used by migrations only."
  type        = string
  default     = "app_owner"
}

variable "application_username" {
  description = "Limited user for the running API."
  type        = string
  default     = "app_runtime"

  validation {
    condition     = var.application_username != var.owner_username
    error_message = "The API must not run as the database owner."
  }
}

variable "application_password_version" {
  description = "Increase by one to generate a new application password. Then run the migration step and restart the API."
  type        = number
  default     = 1
}
