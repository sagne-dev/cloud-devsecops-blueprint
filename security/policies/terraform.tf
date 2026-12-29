# Examples for the rules in terraform.yaml. Never applied.

# ruleid: unreviewed-resource-type
resource "aws_iam_access_key" "never_expires" {
  user = "example"
}

# A name that starts like a reviewed type is still a different type.
# ruleid: unreviewed-resource-type
resource "aws_lb_trust_store" "similar_name" {
  name = "example"
}

# ok: unreviewed-resource-type
resource "aws_vpc" "reviewed" {
  cidr_block = "10.0.0.0/16"
}

# ruleid: missing-cost-tags
provider "aws" {
  region = "us-east-1"
}

# ruleid: missing-cost-tags
provider "aws" {
  default_tags {
    tags = {
      Project     = "example"
      Environment = "staging"
      ManagedBy   = "terraform"
    }
  }
}

# ok: missing-cost-tags
provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      Project     = "example"
      Environment = "staging"
      Owner       = "example"
      ManagedBy   = "terraform"
    }
  }
}
