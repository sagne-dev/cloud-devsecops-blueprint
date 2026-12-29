# ADR-012: Eight alarms on free AWS metrics

- Status: Accepted (not cloud-tested)
- Date: 2026-12-29

## Context

Someone must find out when the API or database is in trouble. The budget is zero, and staging exists only for short periods (ADR-006).

## Decision

- **Only metrics that AWS publishes anyway.** Custom metrics and Container Insights are billed.
- **Alarm on what users notice first:** no healthy task, server errors, slow responses. The rest warn before that happens: memory, CPU and database disk.
- **One notification topic per environment, sent by email.** `alert_email` is required in production and optional in staging.
- **Missing data usually means "fine".** AWS does not report errors or response times without traffic. The exception is `no-healthy-tasks`: there, missing data means no task is registered, so it alarms.
- **`no-healthy-tasks` is silent while `desired_count = 0`**, because an environment without tasks is not broken.
- **The topic has no KMS encryption.** CloudWatch can only publish to an encrypted topic [with a customer-managed key](https://docs.aws.amazon.com/sns/latest/dg/sns-key-management.html), which is billed monthly. Messages contain resource names and metric values, not user data.

## Consequences

- AWS includes [10 alarms per account for free](https://aws.amazon.com/cloudwatch/pricing/) (checked 2026-12-29). One environment uses 8; two together would exceed that.
- The thresholds are starting points, not measurements. Adjust them after seeing real traffic.
- With very little traffic, a few failed requests stay below the error thresholds.
- Nothing calls `/ready`, so a lost database connection is noticed only through failing requests.
- If all of AWS in the region fails, the alarms fail too. An external check would be needed to notice that.
