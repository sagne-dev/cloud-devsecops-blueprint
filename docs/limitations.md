# Known Limitations and Future Work

## Not proven

Nothing has run on AWS. These parts are written and tested only with imitations, so expect mistakes that only a real deployment shows:

- Whether AWS accepts the Terraform configuration, and whether every permission is sufficient.
- Sign-in from GitHub to AWS, and its refusal of other branches and repositories.
- Deployment, automatic rollback, alarms, and restoring an RDS backup.
- Costs. `docs/cost-management.md` is an estimate.

`docs/testing-strategy.md` lists what was tested for each part.

## Missing

- **`main` is not protected.** Failing changes can be merged (`docs/setup.md`).
- **Production cannot be deployed.** Its Terraform code exists, but there is no workflow or approval step.
- **No domain.** So there is no Cloudflare, and staging uses HTTP limited to listed addresses.
- **No preview environments** for pull requests, because each would cost money (ADR-013).
- **No license.** Until the owner adds one, others may read the code but have no general permission to reuse it.

## Deliberate simplifications

- The API has no users or sign-in. Anyone who can reach it can read and add notes. Do not store real data.
- There is no rate limit, so staging depends on its address list.
- Staging tasks have public addresses, to avoid paying for NAT Gateways (ADR-006).
- The number of tasks is fixed. It does not grow with traffic.
- Staging and production would share one AWS account.

Security gaps are marked **Gap** in `docs/security.md`.

## Next steps

| Work | Needs |
|---|---|
| Protect `main` and show that a failing pull request is blocked | A few minutes on GitHub |
| Plan and deploy staging, save evidence, destroy it | AWS account |
| Test rollback, alarms and database recovery in staging | AWS account |
| Production workflow with an approval step | The steps above |
| HTTPS, Cloudflare and rate limits | A domain |
| Let ECS or ECR check image signatures | AWS account |
| Preview environments per pull request | Budget |
