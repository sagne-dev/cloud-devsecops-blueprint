variable "name" {
  description = "Prefix for resource names, such as cloud-devsecops-staging."
  type        = string
}

# --- Who may deploy

variable "repository" {
  description = "GitHub repository as owner@owner-id/name@repository-id. Repositories created since July 2026 use this format, so a reused name cannot gain access."
  type        = string

  validation {
    condition     = can(regex("^[A-Za-z0-9-]+@[0-9]+/[A-Za-z0-9._-]+@[0-9]+$", var.repository))
    error_message = "Use owner@owner-id/name@repository-id, without wildcards."
  }
}

variable "github_environment" {
  description = "GitHub Environment that the deployment job must use."
  type        = string

  validation {
    condition     = can(regex("^[a-z-]+$", var.github_environment))
    error_message = "Use the exact name of one environment, without wildcards."
  }
}

variable "branch" {
  description = "Only this branch may deploy."
  type        = string
  default     = "main"
}

# --- What may be deployed

variable "repository_arn" {
  description = "Image registry to push to."
  type        = string
}

variable "cluster_arn" {
  description = "ECS cluster of the environment."
  type        = string
}

variable "service_arn" {
  description = "ECS service of the API."
  type        = string
}

variable "task_definition_arns" {
  description = "Task definitions without revision, by name: api and migrate."
  type        = map(string)
}

variable "execution_role_arns" {
  description = "Startup roles that task definitions may use."
  type        = list(string)
}
