# ADR-013: Add only the advanced features that cost nothing

- Status: Accepted
- Date: 2026-12-29

## Context

Phase 7 lists optional features. The project has no budget, no AWS account and no domain. A feature that can never be tried is a liability, not an advantage.

## Decision

| Feature | Decision |
|---|---|
| Budget alert | **Added** to the Terraform bootstrap |
| Our own policy rules | **Added** as Semgrep rules |
| List of image contents (SBOM) and signed origin | **Added** to CI. The deployment requires them |
| Cloudflare | **Not added.** It needs a domain |
| Preview environment per pull request | **Not added.** It needs a budget |

### Budget alert

- One budget for the whole account, because untagged resources also cost money. It is created before any environment.
- It counts spending **before credits**. Otherwise it would stay silent until the free credits are gone.
- It warns at 50% and 100% of $5, and when AWS expects the month to exceed it. Staging costs about $1.70 per day, so forgetting it triggers a warning on the second day.
- [AWS charges nothing for budgets that only notify](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/) (checked 2026-12-29).

### Policy rules

Scanners know general mistakes, not this project's decisions. Four rules in `security/policies` enforce them:

| Rule | Reason |
|---|---|
| Only reviewed AWS resource types | A new type can add cost or risk. Keys that never expire are therefore impossible too (ADR-003) |
| Four cost tags on the AWS provider | Costs must be traceable |
| Actions pinned to a full commit SHA | A tag can be moved to other code (ADR-008) |
| No `pull_request_target` | It gives untrusted code access to secrets |

Semgrep was already in CI, and it can test rules against good and bad examples. Trivy was tried first, but its rules could not see the provider's tags.

### Build once, then sign

- **CI builds the image, and the deployment uses that same file.** Before, the deployment built it again, so it deployed something slightly different from what was tested.
- **A separate job signs it**, after all checks pass, and only on `main`. Code that runs during the build can therefore not sign anything.
- **Signing uses GitHub's artifact attestations.** They are free for public repositories, and there is no signing key to protect. Signatures are recorded in a public log that also names the repository, workflow and commit.
- **The deployment verifies before it gets AWS access:** right repository, workflow, branch and commit, and an unchanged file.

## Consequences

- An image can be deployed for 7 days, then GitHub deletes the file. Run CI again for that commit to get a new one.
- Vulnerabilities published after the CI run are not noticed at deployment.
- The signature covers the image file, not the copy in ECR. Someone with push access to ECR could still add another image, and ECS would not check it.
- A signature proves where an image came from, not that it is safe.
- The budget only warns. It stops nothing, and AWS updates spending with a delay. Forecasts need several weeks of history.
- Rules read the source text. They do not see resources inside third-party modules, and none are used today.

## When to reconsider

- **Cloudflare:** once there is a domain. It would add HTTPS for visitors, rate limits and a firewall. The load balancer must then accept traffic only from Cloudflare, or attackers can go around it.
- **Previews:** once there is a budget. Each open pull request would cost about as much as staging, and needs automatic removal, a limit on how many exist, and no access for pull requests from forks. Until then, CI starts the real image for every pull request and removes it afterwards.
