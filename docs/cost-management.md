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

- Set a monthly AWS Budget and billing alerts. `terraform/bootstrap` creates one of $5 that warns by email and is free (ADR-013). It counts spending before credits. It stops nothing, and the data arrives with a delay.
- Tag resources with `Project`, `Environment`, `Owner`, and `ManagedBy`.
- Use small development sizes.
- Set CloudWatch log retention intentionally.
- Avoid always-on preview environments.
- Automatically clean up temporary environments, with safeguards.
- Review unused images, snapshots, disks, and IP addresses.
- Destroy nonessential learning environments after use.

## Estimate

**An estimate, not an invoice.** Nothing has been deployed. Prices are on-demand, for US East (N. Virginia), before tax and credits, and were read on 2026-12-29 from the [AWS price list](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/index.json). The NAT Gateway price comes from an example for US East (Ohio) on its [pricing page](https://aws.amazon.com/vpc/pricing/).

Assumptions: 730 hours per month and almost no traffic. Sizes are the defaults in the Terraform code. Staging runs one task and production two.

| Resource | Price | Staging | Production | Ways to reduce it |
|---|---|---|---|---|
| Load balancer | $0.0225 per hour | $16.43 | $16.43 | Destroy when idle |
| NAT Gateways | $0.045 per hour each | none | $65.70 (2) | One gateway, at the risk of losing internet access with its zone |
| Public IPv4 addresses | $0.005 per hour each | $10.95 (3) | $14.60 (4) | Private tasks, but those need NAT |
| Fargate, 0.25 CPU and 512 MB | $0.04048 per CPU-hour, $0.004445 per GB-hour | $9.01 | $18.02 | ARM tasks cost less; the image is built for x86 |
| RDS `db.t4g.micro` | $0.016 per hour, $0.032 with standby | $11.68 | $23.36 | Reserved capacity for long use |
| Database disk, 20 GB | $0.115 per GB-month, $0.23 with standby | $2.30 | $4.60 | Already the minimum |
| Secrets (2) | $0.40 each per month | $0.80 | $0.80 | None |
| **Total per month** | | **about $51** | **about $144** | |
| **Total per hour** | | **about $0.07** | **about $0.20** | |

A staging test of three hours would therefore use roughly $0.25 of credits. Leaving staging on by accident costs about $51 per month, so destroying it matters more than any other saving.

Not included, because they depend on use: data transfer, requests, stored images ($0.10 per GB-month), logs ($0.50 per GB beyond the free amount), and backups larger than the database.

### Update the estimate

1. Compare the sizes above with the variables in `terraform/modules` and `terraform/environments`.
2. Look up current prices, or use the [AWS Pricing Calculator](https://calculator.aws/).
3. Change the date above.
4. After a real deployment, compare the estimate with the bill.
