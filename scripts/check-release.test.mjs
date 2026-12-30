// Run with: node --test "scripts/*.test.mjs"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findObstacles } from './check-release.mjs';

const reviewers = [{ type: 'User', reviewer: { login: 'someone' } }];
const approval = { type: 'required_reviewers', reviewers };

/** Imitates the parts of GitHub's API that the script reads. */
function fakeGithub({ rules = [approval], environment = 'production', states = ['success'] } = {}) {
  return async (path) => {
    if (path.startsWith('environments?')) {
      return { environments: [{ name: environment, protection_rules: rules }] };
    }
    if (path.startsWith('deployments?')) {
      assert.match(path, /environment=staging&sha=abc&/);
      return states ? [{ id: 1 }] : [];
    }
    assert.match(path, /^deployments\/1\/statuses/);
    return states.map((state) => ({ state }));
  };
}

const check = (options) => findObstacles({ commit: 'abc', github: fakeGithub(options) });

test('allows a commit that worked in staging when approval is required', async () => {
  assert.deepEqual(await check(), []);
});

test('accepts a staging version that was replaced later', async () => {
  assert.deepEqual(await check({ states: ['inactive', 'success', 'in_progress'] }), []);
});

test('refuses without a real approval step', async () => {
  const unprotected = [
    { environment: 'staging' },
    { rules: [] },
    { rules: [{ type: 'wait_timer', wait_timer: 30 }] },
    { rules: [{ type: 'required_reviewers', reviewers: [] }] },
  ];
  for (const options of unprotected) {
    const obstacles = await check(options);
    assert.equal(obstacles.length, 1, JSON.stringify(options));
    assert.match(obstacles[0], /no required reviewer/);
  }
});

test('refuses a commit that did not succeed in staging', async () => {
  for (const states of [null, ['failure', 'in_progress'], ['inactive']]) {
    const obstacles = await check({ states });
    assert.equal(obstacles.length, 1, JSON.stringify(states));
    assert.match(obstacles[0], /staging/);
  }
});

test('stops when GitHub cannot be read', async () => {
  const github = async () => {
    throw new Error('HTTP 403');
  };
  await assert.rejects(findObstacles({ commit: 'abc', github }), /403/);
});
