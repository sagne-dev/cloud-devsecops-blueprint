# Alarms on metrics that AWS provides for free, sent to one notification topic (ADR-012).

locals {
  target_group = {
    LoadBalancer = var.load_balancer_arn_suffix
    TargetGroup  = var.target_group_arn_suffix
  }
  service  = { ClusterName = var.cluster_name, ServiceName = var.service_name }
  database = { DBInstanceIdentifier = var.database_identifier }

  # Each alarm is explained in docs/operations-runbook.md. Keep the names in sync.
  alarms = {
    no-healthy-tasks = {
      description = "No API task is healthy, so the API is down."
      namespace   = "AWS/ApplicationELB"
      metric      = "HealthyHostCount"
      dimensions  = local.target_group
      statistic   = "Maximum"
      comparison  = "LessThanThreshold"
      threshold   = 1
      minutes     = 3
      # AWS stops reporting this metric when no task is registered at all.
      missing_data = "breaching"
      # An environment without tasks is not broken.
      enabled = var.expect_running_tasks
    }
    api-errors = {
      description = "The API returned at least 5 server errors in 5 minutes."
      namespace   = "AWS/ApplicationELB"
      metric      = "HTTPCode_Target_5XX_Count"
      dimensions  = local.target_group
      statistic   = "Sum"
      period      = 300
      threshold   = 5
    }
    load-balancer-errors = {
      description = "The load balancer could not get a response from the API at least 5 times in 5 minutes."
      namespace   = "AWS/ApplicationELB"
      metric      = "HTTPCode_ELB_5XX_Count"
      dimensions  = { LoadBalancer = var.load_balancer_arn_suffix }
      statistic   = "Sum"
      period      = 300
      threshold   = 5
    }
    slow-responses = {
      description = "The slowest 5% of requests have taken over 1 second for 10 minutes."
      namespace   = "AWS/ApplicationELB"
      metric      = "TargetResponseTime"
      dimensions  = local.target_group
      percentile  = "p95"
      threshold   = 1
      minutes     = 10
    }
    api-memory-high = {
      description = "API tasks have used over 85% of their memory for 10 minutes. At 100% they are stopped."
      namespace   = "AWS/ECS"
      metric      = "MemoryUtilization"
      dimensions  = local.service
      threshold   = 85
      minutes     = 10
    }
    api-cpu-high = {
      description = "API tasks have used over 85% of their CPU for 10 minutes."
      namespace   = "AWS/ECS"
      metric      = "CPUUtilization"
      dimensions  = local.service
      threshold   = 85
      minutes     = 10
    }
    database-storage-low = {
      description = "The database has less than 20% of its disk left. When it is full, writes fail."
      namespace   = "AWS/RDS"
      metric      = "FreeStorageSpace"
      dimensions  = local.database
      statistic   = "Minimum"
      comparison  = "LessThanThreshold"
      threshold   = var.database_storage_gb * pow(1024, 3) * 0.2 # The metric is in bytes.
      minutes     = 5
    }
    database-cpu-high = {
      description = "The database has used over 80% of its CPU for 15 minutes."
      namespace   = "AWS/RDS"
      metric      = "CPUUtilization"
      dimensions  = local.database
      threshold   = 80
      minutes     = 15
    }
  }
}

# Not encrypted with a KMS key: CloudWatch can only use a customer-managed key, which is
# billed monthly. Messages contain resource names and metric values, no user data.
# Accepted exception, see docs/security.md.
#trivy:ignore:AWS-0095:exp:2027-06-30
resource "aws_sns_topic" "alerts" {
  name = "${var.name}-alerts"
}

# AWS sends a confirmation link first. Nothing is delivered until it is opened.
resource "aws_sns_topic_subscription" "email" {
  count = var.alert_email == null ? 0 : 1

  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

resource "aws_cloudwatch_metric_alarm" "this" {
  for_each = local.alarms

  alarm_name        = "${var.name}-${each.key}"
  alarm_description = "${each.value.description} See docs/operations-runbook.md."

  namespace   = each.value.namespace
  metric_name = each.value.metric
  dimensions  = each.value.dimensions

  # A percentile replaces the ordinary statistic. AWS accepts only one of them.
  statistic                             = can(each.value.percentile) ? null : try(each.value.statistic, "Average")
  extended_statistic                    = try(each.value.percentile, null)
  evaluate_low_sample_count_percentiles = can(each.value.percentile) ? "ignore" : null

  comparison_operator = try(each.value.comparison, "GreaterThanOrEqualToThreshold")
  threshold           = each.value.threshold
  period              = try(each.value.period, 60)
  evaluation_periods  = try(each.value.minutes, 1)
  treat_missing_data  = try(each.value.missing_data, "notBreaching")

  actions_enabled = try(each.value.enabled, true)
  alarm_actions   = [aws_sns_topic.alerts.arn]
  ok_actions      = [aws_sns_topic.alerts.arn]
}
