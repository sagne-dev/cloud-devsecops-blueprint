# Cost Management

## Cost principles

Cloud cost varies by region, usage, service configuration, data transfer, and pricing changes. Do not publish a fixed monthly price without a dated estimate based on the selected region and configuration.

## Zero-dollar plan

- Local development, Docker and Terraform validation cost nothing. GitHub Actions standard runners are free for public repositories.
- Cloud testing uses AWS free plan credits, if the account qualifies, and staging is destroyed after each test.
- Stay on the AWS free plan. Do not upgrade to the paid plan: usage beyond the credits is charged there.
- Terms checked 2026-12-26: [AWS free plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html). Check again before opening an account.
- Free plan accounts may restrict RDS sizes and backup retention. Check this before the first apply.
- See ADR-006 for the design trade-offs.

## Cost-sensitive resources

- NAT Gateways and data processing.
- Application Load Balancers.
- RDS instance hours and allocated storage.
- ECS Fargate CPU and memory.
- CloudWatch log ingestion, retention, and alarms.
- ECR image storage.
- Data transfer and Cloudflare plan features.

## Alarms

Each environment has 8 alarms. AWS includes [10 per account for free](https://aws.amazon.com/cloudwatch/pricing/) and charges $0.10 per month for each further one (US East, checked 2026-12-29). Staging alone therefore stays within the free amount; staging and production together would not.

Restoring a database (`docs/recovery.md`) creates a second one, and both are billed until one is deleted.

## Required controls

- Set a monthly AWS Budget and billing alerts.
- Tag resources with `Project`, `Environment`, `Owner`, and `ManagedBy`.
- Use small development sizes.
- Set CloudWatch log retention intentionally.
- Avoid always-on preview environments.
- Automatically clean up temporary environments, with safeguards.
- Review unused images, snapshots, disks, and IP addresses.
- Destroy nonessential learning environments after use.

## Estimate procedure

1. Select AWS region.
2. Record service and resource sizes.
3. Estimate hours running per month.
4. Estimate storage, requests, and data transfer.
5. Use AWS Pricing Calculator.
6. Record estimate date and assumptions.
7. Revisit after actual usage.

## Required report

Include a table with resource, sizing assumption, estimated monthly cost, pricing source/date, and optimization option. Label estimates as estimates, not invoices.
