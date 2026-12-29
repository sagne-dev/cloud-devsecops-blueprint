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

variable "image_tag" {
  description = "Full commit SHA of the image to run."
  type        = string
}

variable "desired_count" {
  description = "Number of API tasks. Use 0 for the first apply, before the image and database user exist."
  type        = number
}

variable "allowed_cidrs" {
  description = "Addresses that may use staging, such as your own public IP followed by /32. Traffic is not encrypted."
  type        = set(string)
}

variable "alert_email" {
  description = "Address that receives alarms. AWS asks it to confirm first. Null turns emails off."
  type        = string
  default     = null
}
