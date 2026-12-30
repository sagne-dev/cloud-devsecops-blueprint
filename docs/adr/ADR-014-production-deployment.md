# ADR-014: Release to production only after staging and an approval

- Status: Accepted (not cloud-tested)
- Date: 2026-12-30

## Context

Production needs human approval (ADR-004). GitHub can pause a job until a reviewer approves it, but that is a setting of the GitHub Environment, not of the workflow. If the environment does not exist, GitHub [creates it without any protection](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments), and the deployment would continue without asking.

## Decision

- **A separate workflow, `deploy-production.yml`**, started by hand from `main`. Its own AWS role trusts only the `production` environment (ADR-003).
- **It checks before anyone is asked to approve.** `scripts/check-release.mjs` stops the release unless:
  - the `production` environment has a required reviewer, and
  - the same commit was deployed to staging successfully.
- **Production gets the exact image that ran in staging:** the file that CI built and signed for that commit (ADR-013).
- **Both environments use one shared action, `.github/actions/deploy`.** What works in staging is then also what runs in production.

## Consequences

- If `main` changed after the staging deployment, deploy the new commit to staging first.
- The image is available for 7 days after CI. An approval given later fails, and changes nothing.
- "Successful in staging" means that the workflow succeeded. With `desired_count = 0`, that is also true without a running API.
- The check covers mistakes, not attacks. Someone who can change `main` can change the check, and an administrator can turn the approval off or skip it. The rule on `main` makes such a change visible in a pull request, but does not require a second person.
- With only one maintainer, the person who starts a release also approves it. It is a pause to think, not a second opinion.
- Staging must have existed recently, so each release costs a little staging time.
