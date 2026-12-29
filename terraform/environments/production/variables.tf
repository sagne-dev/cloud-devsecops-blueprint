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

  validation {
    condition     = var.desired_count == 0 || var.desired_count >= 2
    error_message = "Run at least two tasks, so one failure does not stop the API."
  }
}

variable "certificate_arn" {
  description = "ACM certificate for the API's domain, in the same region."
  type        = string
  nullable    = false

  # Without this, a missing certificate would silently mean unencrypted HTTP.
  validation {
    condition     = startswith(var.certificate_arn, "arn:aws:acm:")
    error_message = "Production requires an ACM certificate for HTTPS."
  }
}

variable "alert_email" {
  description = "Address that receives alarms. AWS asks it to confirm first."
  type        = string
  nullable    = false
}
