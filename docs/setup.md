# Setup

Choose how far you want to go:

| Goal | Needs | Cost | Tested |
|---|---|---|---|
| Run the API | Node.js 24, Docker Desktop | None | Yes, with a fresh clone on Windows |
| Run all checks | Also Terraform 1.17 and Git Bash | None | Yes |
| Deploy staging | Also an AWS account and approval | About $0.07 per hour (`docs/cost-management.md`) | **No** |

## Run it locally

Keep the project outside OneDrive, because Docker cannot read OneDrive's cloud-backed files:

```powershell
git clone https://github.com/sagne-dev/cloud-devsecops-blueprint.git C:\dev\cloud-devsecops
cd C:\dev\cloud-devsecops
docker compose --profile app up --detach --build --wait
Invoke-RestMethod http://localhost:3001/ready
```

`README.md` explains how to develop without Docker and how to run the tests, scans and Terraform checks.

| Problem | Solution |
|---|---|
| `invalid file request Dockerfile` | Move the project outside OneDrive |
| Port 3001 or 5433 is in use | Stop `npm run dev`, or the other program using the port |
| Docker cannot connect | Start Docker Desktop and wait until it is running |

## Protect `main`

Free, and needed before connecting AWS: anyone who can change `main` can run code with access to the database (`docs/security.md`).

On GitHub, open **Settings → Rules → Rulesets → New branch ruleset**:

1. Set **Enforcement status** to **Active**, and target the default branch.
2. Leave the bypass list empty, so the rule also applies to you.
3. Keep **Restrict deletions** and **Block force pushes** on.
4. Turn on **Require a pull request before merging**, with 0 required approvals if you work alone. You cannot approve your own pull request.
5. Turn on **Require status checks to pass**, and add `CI passed`.

Then open a pull request with a failing test, to see that it cannot be merged.

From now on, every change goes through a pull request:

```powershell
git switch -c my-change
```

```powershell
git push -u origin my-change
```

Open the pull request from the link that Git prints, wait for `CI passed`, then merge it.

## Publish the project site

Free for public repositories. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**. This is needed once.

After that, every change to `site/` on `main` is published by `.github/workflows/publish-site.yml`. To publish by hand, open **Actions → Publish site → Run workflow**. To take the page offline, use **Unpublish site** on the same settings page.

## Deploy staging to AWS

> **Not tested, and not free.** Read ADR-006 first. The free plan is limited in time, so open an account only when you are ready to test.

Follow this order. Each step needs the previous one:

1. **Account:** sign up for the AWS free plan and protect the root user with MFA. Use IAM Identity Center for daily work.
2. **Spending limit:** none exists in AWS. Plan to destroy staging the same day. Step 4 creates a warning by email.
3. **Install the AWS CLI:** `winget install Amazon.AWSCLI`
4. **Budget alert, state bucket and GitHub identity:** `terraform/bootstrap/README.md`
5. **Staging and the first deployment:** `terraform/environments/README.md`
6. **Check:** "Deployment verification" in `docs/operations-runbook.md`
7. **Remove it the same day:** `docs/teardown.md`
