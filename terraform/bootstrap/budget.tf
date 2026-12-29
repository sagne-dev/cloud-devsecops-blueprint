# Emails a warning when the whole account spends too much (ADR-013). AWS does not charge for
# this. It only warns: it stops nothing, and spending data arrives with a delay.
resource "aws_budgets_budget" "monthly" {
  name         = "${var.project}-monthly"
  budget_type  = "COST"
  time_unit    = "MONTHLY"
  limit_amount = tostring(var.monthly_budget_usd)
  limit_unit   = "USD"

  # Credits would hide spending until they run out, which is when the warning is too late.
  cost_types {
    include_credit = false
    include_refund = false
  }

  dynamic "notification" {
    for_each = {
      half_spent      = { type = "ACTUAL", percent = 50 }
      all_spent       = { type = "ACTUAL", percent = 100 }
      likely_exceeded = { type = "FORECASTED", percent = 100 }
    }

    content {
      notification_type          = notification.value.type
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value.percent
      threshold_type             = "PERCENTAGE"
      subscriber_email_addresses = [var.budget_email]
    }
  }
}
