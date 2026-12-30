// Decides whether a commit may be released to production (ADR-014).
// Usage: node scripts/check-release.mjs <owner/repository> <commit SHA>
// Needs the GitHub CLI, signed in. Used by .github/workflows/deploy-production.yml.
import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

/**
 * @param {object} options
 * @param {string} options.commit
 * @param {(path: string) => Promise<any>} options.github Reads a path below the repository from GitHub's API.
 * @returns {Promise<string[]>} Reasons not to release. Empty means that nothing stands in the way.
 */
export async function findObstacles({ commit, github }) {
  const [approval, staging] = await Promise.all([
    requiresApproval(github),
    succeededInStaging(github, commit),
  ]);
  const obstacles = [];
  if (!approval) {
    obstacles.push(
      'The GitHub environment "production" does not exist or has no required reviewer.',
    );
  }
  if (!staging) obstacles.push('This commit has not been deployed to staging successfully.');
  return obstacles;
}

/** GitHub creates a missing environment without protection, so the approval could be skipped. */
async function requiresApproval(github) {
  const { environments } = await github('environments?per_page=100');
  const production = environments.find(({ name }) => name === 'production');
  return (production?.protection_rules ?? []).some(
    ({ type, reviewers }) => type === 'required_reviewers' && reviewers?.length > 0,
  );
}

async function succeededInStaging(github, commit) {
  const deployments = await github(`deployments?environment=staging&sha=${commit}&per_page=100`);
  for (const { id } of deployments) {
    // The full history: a later deployment changes the newest state to "inactive".
    const statuses = await github(`deployments/${id}/statuses?per_page=100`);
    if (statuses.some(({ state }) => state === 'success')) return true;
  }
  return false;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [repository, commit] = process.argv.slice(2);
  if (!repository || !commit)
    throw new Error('Usage: check-release.mjs <owner/repository> <commit>');

  const run = promisify(execFile);
  const github = async (path) =>
    JSON.parse((await run('gh', ['api', `repos/${repository}/${path}`])).stdout);

  const obstacles = await findObstacles({ commit, github });
  for (const obstacle of obstacles) console.error(`::error::${obstacle}`);
  if (obstacles.length > 0) process.exitCode = 1;
  else console.log('Ready to be approved.');
}
