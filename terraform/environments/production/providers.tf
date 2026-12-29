provider "aws" {
  region = local.region

  # Stops an apply that uses credentials for the wrong account.
  allowed_account_ids = [var.aws_account_id]

  default_tags {
    tags = {
      Project     = "cloud-devsecops"
      Environment = "production"
      Owner       = var.owner
      ManagedBy   = "terraform"
    }
  }
}
