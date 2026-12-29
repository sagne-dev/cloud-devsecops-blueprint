# The bucket name contains the AWS account ID, so it is supplied during
# initialization: see ../README.md.
terraform {
  backend "s3" {
    key          = "production/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}
