# Requirements and Acceptance Criteria

## Functional requirements

- FR-01: Provide a sample TypeScript HTTP API with `/health` and `/ready` endpoints.
- FR-02: Build and run the API as a Docker container.
- FR-03: Provision AWS resources using Terraform.
- FR-04: Support separate staging and production environments.
- FR-05: Run CI on pull requests.
- FR-06: Scan code, dependencies, secrets, and container images.
- FR-07: Authenticate GitHub Actions to AWS using OIDC.
- FR-08: Publish immutable container images to ECR.
- FR-09: Deploy the application to ECS Fargate.
- FR-10: Store runtime secrets in AWS Secrets Manager.
- FR-11: Send application logs to CloudWatch.
- FR-12: Provide documented deployment, rollback, and teardown procedures.
- FR-13: Provide cost estimates and resource tags.
- FR-14: Optionally integrate Cloudflare when account and domain are available.

## Non-functional requirements

- NFR-01: Strict TypeScript and explicit configuration validation.
- NFR-02: Modular, readable, maintainable code.
- NFR-03: Least-privilege IAM and network access.
- NFR-04: No long-lived AWS keys in GitHub Actions.
- NFR-05: No secrets committed to Git.
- NFR-06: Repeatable infrastructure from documented Terraform configuration.
- NFR-07: Automated tests and quality checks.
- NFR-08: Logs must not expose credentials or sensitive data.
- NFR-09: Infrastructure must be tagged and cost-aware.
- NFR-10: All cloud provisioning and destructive operations require human approval.

## Acceptance criteria

Checked on 2026-12-30. Evidence is in `docs/testing-strategy.md`.

| Criterion | Status |
|---|---|
| A new developer can follow the README to run the sample API locally | Met. Tested with a fresh clone on Windows |
| Docker image builds and runs locally as a non-root user | Met |
| CI passes on a clean pull request and blocks failing checks | **Partly.** CI passes, but `main` has no rule that blocks merging |
| Terraform formatting and validation pass | Met |
| Terraform plan shows the intended resources and no unexpected public database access | **Open.** Tested with a mocked provider; a real plan needs an AWS account |
| OIDC trust is restricted to the intended GitHub repository and ref/environment | **Written.** AWS has never evaluated it |
| No static AWS access keys are stored in GitHub | Met. The workflows use none |
| Staging deployment completes and the health endpoint responds | **Open.** Needs an AWS account |
| Logs appear in the intended CloudWatch log group | **Open.** Needs an AWS account |
| Production deployment is protected by approval | **Partly.** The workflow refuses to run without a required reviewer, which was tested outside GitHub Actions. The approval itself is not set up yet |
| Teardown instructions identify dependencies and data-loss implications | Met. `docs/teardown.md`, not tested on AWS |
| Documentation clearly labels features that have not been cloud-tested | Met |
