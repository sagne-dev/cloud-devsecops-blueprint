# Cloud Infrastructure & DevSecOps Blueprint

A reusable Infrastructure-as-Code and secure CI/CD reference implementation for deploying a containerized Node.js application to AWS.

**[See the project site](https://sagne-dev.github.io/cloud-devsecops-blueprint/)** for an illustrated tour of the whole project.

[![Watch the demo video: a ship passes the security gates one by one](docs/images/demo-video.jpg)](https://sagne-dev.github.io/cloud-devsecops-blueprint/demo.mp4)

*Demo video, 54 seconds, with captions and no sound.*

> **Status:** The planned code is written. The API, image and CI are tested. **Nothing has been deployed to AWS**: the project has no budget, so the AWS parts are tested only with imitations. Not production-ready.

Start with the [demo](docs/demo.md), which takes about five minutes and needs no AWS account, or read what [does not work or is untested](docs/limitations.md).

| Feature | Status |
|---|---|
| Sample API, migrations and tests | Implemented and locally tested |
| Docker image | Implemented and locally tested |
| CI and security scans | Implemented and passing on GitHub. `main` accepts only pull requests that pass, checked with a failing one |
| Signed image with a list of its contents (SBOM), and project policy rules | Implemented and working on GitHub |
| Limited database user for the API | Implemented and locally tested |
| Terraform: state bucket, budget alert, network, security groups, image registry, database, load balancer, ECS, alarms, deployment role, staging and production environments | Written and locally validated. Not cloud-tested |
| Staging deployment workflow | Written. The deployment script has unit tests. Never run against AWS |
| Alarm, incident and database recovery guides | Written. Backup and restore tested on local PostgreSQL only |
| Production deployment workflow with approval | Written. Its release check has unit tests. Never run, and production does not exist (ADR-006) |
| Project site in `site/` | Implemented and tested. Independent of AWS (ADR-015) |

## Goals

- Provision repeatable AWS infrastructure with Terraform.
- Package a sample TypeScript API with Docker.
- Run CI checks and security scans on pull requests.
- Authenticate GitHub Actions to AWS using OIDC and short-lived credentials.
- Deploy to ECS Fargate with a workflow that is started by hand.
- Store application secrets outside source control.
- Collect logs, metrics, and basic operational alerts.
- Document costs, architecture decisions, recovery, and teardown.

## Target architecture

```mermaid
flowchart TB
  PR[Pull request] --> CI[CI: tests and security scans]
  CI -->|merge| MAIN[main]
  MAIN -->|started by hand| DEP[Deploy staging workflow]
  DEP -->|short-lived credentials| IAM[AWS IAM role]
  IAM --> ECR[Amazon ECR]
  ECR --> ECS[ECS Fargate]
  U[Users] --> ALB[Load balancer] --> ECS
  ECS --> RDS[(RDS PostgreSQL)]
  SM[Secrets Manager] --> ECS
  ECS --> CW[CloudWatch logs and alarms]
```

Terraform describes all AWS parts. Network, deployment and secret diagrams are in `docs/architecture.md`.

## Repository layout

```text
.
├── .github/
│   ├── actions/
│   │   └── deploy/
│   └── workflows/
├── app/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── database/
│   │   └── utils/
│   ├── certs/
│   ├── migrations/
│   ├── tests/
│   ├── .dockerignore
│   ├── Dockerfile
│   └── package.json
├── terraform/
│   ├── bootstrap/
│   ├── modules/
│   │   ├── environment/
│   │   ├── networking/
│   │   ├── security/
│   │   ├── registry/
│   │   ├── database/
│   │   ├── compute/
│   │   ├── load-balancer/
│   │   ├── observability/
│   │   └── github-oidc/
│   ├── environments/
│   │   ├── staging/
│   │   └── production/
│   └── testing/
├── scripts/
├── security/
│   ├── policies/
│   └── compose.yaml
├── site/
│   ├── src/
│   └── tests/
├── docs/
│   ├── architecture.md
│   ├── setup.md
│   ├── teardown.md
│   ├── demo.md
│   ├── limitations.md
│   ├── implementation-plan.md
│   ├── requirements.md
│   ├── security.md
│   ├── testing-strategy.md
│   ├── operations-runbook.md
│   ├── recovery.md
│   ├── database-migrations.md
│   ├── cost-management.md
│   ├── images/
│   └── adr/
├── .gitattributes
├── .gitignore
├── compose.yaml
├── CLAUDE.md
├── LICENSE
└── README.md
```

## Run locally

You need Node.js 24 and Docker Desktop. Commands are for PowerShell, starting in the repository root.

Start PostgreSQL on `127.0.0.1:5433` and wait until it is healthy:

```powershell
docker compose up -d --wait
```

Install the exact locked dependencies, create your local settings, and apply the database migrations:

```powershell
cd app
npm ci
Copy-Item .env.example .env
npm run migrate:dev
```

Start the API. It restarts when you change a file:

```powershell
npm run dev
```

In a second terminal, try it:

```powershell
Invoke-RestMethod http://localhost:3001/ready
Invoke-RestMethod http://localhost:3001/notes -Method Post -ContentType application/json -Body '{"title":"First note"}'
Invoke-RestMethod http://localhost:3001/notes
```

| Endpoint | Purpose |
|---|---|
| `GET /health` | The process is running. Does not check the database |
| `GET /ready` | The API can reach PostgreSQL; returns 503 if not |
| `POST /notes` | Create a note: `title` (1–200 characters), optional `body` |
| `GET /notes?limit=20&offset=0` | List notes, newest first |
| `GET /notes/:id` | Fetch one note |

### Checks

Run these from `app/`:

| Command | Checks |
|---|---|
| `npm run format:check` | Formatting (`npm run format` fixes it) |
| `npm run lint` | Code quality and unsafe TypeScript |
| `npm run typecheck` | Types |
| `npm run test:unit` | Logic and HTTP behavior, without a database |
| `npm run test:integration` | API against real PostgreSQL. Recreates the separate `app_test` database |
| `npm run build` | Compiles to `dist/` |

Stop the database with `docker compose down`. Adding `-v` also **permanently deletes** its data.

## Project site

`site/` contains the page that explains this project. It is a static React page, published on GitHub Pages and unrelated to AWS (ADR-015). Run from the repository root:

```powershell
npm ci --prefix site
```

```powershell
npm run dev --prefix site
```

Open the address that it prints. `npm test --prefix site` checks that the page still agrees with the documentation. Text is in `site/src/content`.

## Run in Docker

Build the image, start PostgreSQL, apply migrations, then start the API on port 3001. Stop `npm run dev` first, because it uses the same port. Run from the repository root:

```powershell
docker compose --profile app up --detach --build --wait
```

If the build fails with `invalid file request Dockerfile`, the project is in a OneDrive folder and Docker cannot read OneDrive's cloud-backed files. Move the project outside OneDrive, for example to `C:\dev`.

Here the API runs as a limited database user, as planned for AWS. The migration step creates that user (ADR-009). `npm run dev` uses the owner instead, to keep setup simple.

Follow the API logs (Ctrl+C stops following, not the API):

```powershell
docker compose logs --follow api
```

Check that an image is non-root, contains only production files, becomes healthy and stops cleanly:

```powershell
node scripts/verify-image.mjs cloud-devsecops-api:local
```

Stop everything and keep the data:

```powershell
docker compose --profile app down
```

To run the image elsewhere, supply the `DB_*` settings from `app/.env.example` as environment variables. Apply migrations first by running the same image with the command `dist/database/migrate.js`. To create the limited user as well, run that step as the database owner with `APP_DB_USER` and `APP_DB_PASSWORD` set.

## Security scans

CI runs these on every pull request. To run them locally from the repository root:

```powershell
docker compose -f security/compose.yaml run --rm gitleaks
```

```powershell
docker compose -f security/compose.yaml run --rm semgrep
```

The Semgrep scan includes the project rules in `security/policies` (ADR-013). Test those rules against their examples after changing them:

```powershell
docker compose -f security/compose.yaml run --rm policy-tests
```

Trivy scans the finished image, so build and save it first:

```powershell
docker build --tag cloud-devsecops-api:local app
New-Item -ItemType Directory -Force security/.work
docker save cloud-devsecops-api:local --output security/.work/image.tar
docker compose -f security/compose.yaml run --rm trivy
```

List everything inside the saved image, in `security/.work/sbom.cdx.json`:

```powershell
docker compose -f security/compose.yaml run --rm sbom
```

The first run downloads each scanner, which can take several minutes. What each scan blocks on, and how to record an exception, is in `docs/security.md`.

## Check the deployment scripts

`scripts/deploy-ecs.mjs` updates ECS, and `scripts/check-release.mjs` decides whether a commit may go to production. Their tests imitate AWS and GitHub, so they need no account. CI runs them too:

```powershell
node --test "scripts/*.test.mjs"
```

## Check the Terraform code

Requires Terraform 1.17 (`winget install Hashicorp.Terraform`). This checks formatting, validates and tests every module and environment. It uses a mocked AWS provider, so it needs no account and creates nothing. Run it in Git Bash, WSL, Linux or macOS:

```bash
bash scripts/check-terraform.sh
```

The first run downloads the AWS provider, which is several hundred megabytes. To check for insecure settings:

```powershell
docker compose -f security/compose.yaml run --rm trivy-config
```

Do not run `terraform apply`. Creating the state bucket is described in `terraform/bootstrap/README.md`, and deploying staging in `terraform/environments/README.md`. Both need an AWS account and explicit approval. The **Deploy staging** and **Deploy production** workflows cannot work until then. `docs/setup.md` gives the full order.

## Documentation

| Question | Document |
|---|---|
| How do I set it up, locally or on AWS? | `docs/setup.md` |
| How do I remove it? | `docs/teardown.md` |
| How does it work? | `docs/architecture.md` |
| Why was it built this way? | `docs/adr/` |
| What would it cost? | `docs/cost-management.md` |
| How is it secured? | `docs/security.md` |
| What was tested, and how? | `docs/testing-strategy.md` |
| What do I do when something breaks? | `docs/operations-runbook.md`, `docs/recovery.md` |
| What is missing? | `docs/limitations.md` |

## Safety and cost

- Never commit credentials, state files, `.env` files, private keys, or Terraform plan files.
- Do not use AWS root credentials in automation.
- Do not run `terraform apply`, destroy resources, or create billable resources without explicit human approval.
- Use least-privilege IAM and short-lived OIDC credentials.
- Configure billing alerts and resource tagging before provisioning.
- Use `terraform plan` and review its output before every apply.
- A successful CI pipeline does not by itself prove that a system is secure or production-ready.

## License

[MIT](LICENSE). You may use, change and share this project if you keep the copyright notice. It comes without any warranty. The packages it uses, and Amazon's certificates in `app/certs`, have their own terms.
