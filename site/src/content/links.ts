export const repository = 'https://github.com/sagne-dev/cloud-devsecops-blueprint';

/** Link to a file in the repository. A test checks that every linked file exists. */
export const file = (path: string): string => `${repository}/blob/main/${path}`;

export const evidence = {
  blockedPullRequest: `${repository}/pull/2`,
  ciRuns: `${repository}/actions/workflows/ci.yml`,
  signingRun: `${repository}/actions/runs/52492803708`,
  signatures: `${repository}/attestations`,
};
