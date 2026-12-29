# The provider is mocked: these tests need no AWS account and create nothing.
mock_provider "aws" {
  source = "../../testing/aws"
}

variables {
  name                     = "test"
  alert_email              = "alerts@example.com"
  load_balancer_arn_suffix = "app/test/0"
  target_group_arn_suffix  = "targetgroup/test/0"
  cluster_name             = "test"
  service_name             = "api"
  expect_running_tasks     = true
  database_identifier      = "test"
  database_storage_gb      = 20
}

run "alarms_notify_someone" {
  assert {
    condition = alltrue([
      for alarm in aws_cloudwatch_metric_alarm.this :
      alarm.actions_enabled && contains(alarm.alarm_actions, aws_sns_topic.alerts.arn)
    ])
    error_message = "Every alarm must send a notification."
  }

  assert {
    condition     = aws_sns_topic_subscription.email[0].endpoint == "alerts@example.com"
    error_message = "Notifications must reach the configured address."
  }
}

run "missing_tasks_count_as_down" {
  assert {
    condition     = aws_cloudwatch_metric_alarm.this["no-healthy-tasks"].treat_missing_data == "breaching"
    error_message = "AWS reports nothing when no task is registered, so missing data must raise the alarm."
  }
}

run "storage_threshold_is_in_bytes" {
  assert {
    condition     = aws_cloudwatch_metric_alarm.this["database-storage-low"].threshold == 4294967296
    error_message = "20% of 20 GB is 4 GiB."
  }
}

run "stays_within_the_free_alarms" {
  assert {
    condition     = length(aws_cloudwatch_metric_alarm.this) <= 10
    error_message = "Only 10 alarms per account are free (ADR-012)."
  }
}

run "quiet_without_tasks_or_address" {
  variables {
    alert_email          = null
    expect_running_tasks = false
  }

  assert {
    condition = (
      !aws_cloudwatch_metric_alarm.this["no-healthy-tasks"].actions_enabled &&
      aws_cloudwatch_metric_alarm.this["database-storage-low"].actions_enabled
    )
    error_message = "Only the missing tasks are expected. Database alarms must stay on."
  }

  assert {
    condition     = length(aws_sns_topic_subscription.email) == 0
    error_message = "Without an address there is nothing to subscribe."
  }
}

run "rejects_invalid_address" {
  command = plan

  variables {
    alert_email = "not-an-address"
  }

  expect_failures = [var.alert_email]
}
