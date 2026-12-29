variable "name" {
  description = "Repository name, such as cloud-devsecops-staging."
  type        = string
}

variable "retained_image_count" {
  description = "How many images to keep. A rollback is only possible to an image that still exists."
  type        = number
  default     = 10

  validation {
    condition     = var.retained_image_count >= 2
    error_message = "Keep at least two images, so the previous version stays available."
  }
}

variable "disposable" {
  description = "Allow destroying the repository while it still contains images. Only for environments that hold nothing of value."
  type        = bool
}
