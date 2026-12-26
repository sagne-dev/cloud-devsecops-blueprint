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

- A new developer can follow the README to run the sample API locally.
- Docker image builds and runs locally as a non-root user.
- CI passes on a clean pull request and blocks failing checks.
- Terraform formatting and validation pass.
- Terraform plan shows the intended resources and no unexpected public database access.
- OIDC trust is restricted to the intended GitHub repository and ref/environment.
- No static AWS access keys are stored in GitHub.
- Staging deployment completes and the health endpoint responds.
- Logs appear in the intended CloudWatch log group.
- Production deployment is protected by approval.
- Teardown instructions identify dependencies and data-loss implications.
- Documentation clearly labels features that have not been cloud-tested.
