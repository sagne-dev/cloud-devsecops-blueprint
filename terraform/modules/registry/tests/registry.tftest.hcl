# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {}

variables {
  name       = "test"
  disposable = false
}

run "images_are_protected" {
  assert {
    condition     = aws_ecr_repository.this.image_tag_mutability == "IMMUTABLE"
    error_message = "Image tags must not be reusable."
  }

  assert {
    condition     = aws_ecr_repository.this.image_scanning_configuration[0].scan_on_push
    error_message = "Images must be scanned when pushed."
  }

  assert {
    condition     = !aws_ecr_repository.this.force_delete
    error_message = "A permanent repository must not be deleted while it contains images."
  }
}

run "keeps_the_requested_number_of_images" {
  variables {
    retained_image_count = 5
  }

  assert {
    condition     = jsondecode(aws_ecr_lifecycle_policy.this.policy).rules[1].selection.countNumber == 5
    error_message = "The lifecycle policy must use retained_image_count."
  }
}

run "rejects_no_rollback_image" {
  command = plan

  variables {
    retained_image_count = 1
  }

  expect_failures = [var.retained_image_count]
}
