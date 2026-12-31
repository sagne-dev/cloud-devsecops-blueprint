# Demo

Short on time? Watch the [54-second video](https://sagne-dev.github.io/cloud-devsecops-blueprint/demo.mp4) (`site/public/demo.mp4`). It has captions and no sound. Its terminal scene is an animation of real output from the commands in sections 3 and 4.

About five minutes, without an AWS account. The steps below also work as a script for a longer video: **Say** is the spoken text.

Start the project first (`docs/setup.md`) and run everything from the repository root in PowerShell. Everything shown is local and uses made-up data.

## 1. The problem

Show the diagram in `README.md`.

**Say:** "This project takes a small API from a pull request to AWS, with security checks along the way. I have no cloud budget, so it has never been deployed to AWS. I will show what I can prove, and tell you what I cannot."

## 2. The running API

```powershell
Invoke-RestMethod http://localhost:3001/notes -Method Post -ContentType application/json -Body '{"title":"Demo"}'
Invoke-RestMethod http://localhost:3001/ready
```

**Say:** "The API and PostgreSQL run in containers. The API stores a note, and `/ready` confirms that it can reach the database."

## 3. A limited database user

Try to delete the table with the API's own credentials:

```powershell
docker compose exec -e PGPASSWORD=local-runtime-only postgres psql -h 127.0.0.1 -U app_runtime -d app -c "DROP TABLE notes"
```

Expected: `ERROR:  must be owner of table notes`

**Say:** "Even if someone took over the API, they could not delete tables. Only the separate migration step can change the schema."

## 4. When the database fails

```powershell
docker compose stop postgres
curl.exe -i http://localhost:3001/health
curl.exe -i http://localhost:3001/ready
docker compose start postgres
```

Expected: `200` for `/health` and `503` for `/ready`.

**Say:** "The process is healthy, but not ready. Restarting it would not fix the database, so only `/health` decides whether a container is replaced."

## 5. The container

```powershell
node scripts/verify-image.mjs cloud-devsecops-api:local
```

**Say:** "This script starts the real image and checks it: no root user, no development files, a clean stop. CI runs the same script."

## 6. The security gates

Open the [CI runs](https://github.com/sagne-dev/cloud-devsecops-blueprint/actions/workflows/ci.yml) and show one.

![A CI run on GitHub with status Success](images/ci-passed.png)

**Say:** "Each change is tested and scanned for secrets, unsafe code, vulnerable packages and insecure cloud settings. I also gave each scanner something bad, to see it fail."

## 7. The cloud part

Show `.github/workflows/deploy-staging.yml`, `.github/actions/deploy`, then `terraform/modules/github-oidc`.

**Say:** "CI signs the image it tested, and the deployment refuses any other. There are no AWS keys in GitHub. AWS is set up to trust one repository, one branch and one environment, for a short time. The job that builds the code never gets that access. Production also needs an approval, and the same commit must have worked in staging."

## 8. What is missing

Show `docs/limitations.md`.

**Say:** "The Terraform tests check my logic, but only a real deployment can show that AWS agrees. That is the next step."
