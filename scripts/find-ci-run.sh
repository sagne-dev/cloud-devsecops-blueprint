#!/usr/bin/env bash
# Prints "run=<id>" for the successful CI run of a commit on main, or fails if there is none.
# That run holds the signed image (ADR-013).
# Usage: find-ci-run.sh <full commit SHA>
# Needs the GitHub CLI, signed in.
set -euo pipefail

run=$(gh run list \
  --repo "${GITHUB_REPOSITORY:-sagne-dev/cloud-devsecops-blueprint}" \
  --workflow ci.yml --commit "$1" --branch main --event push --status success \
  --limit 1 --json databaseId --jq '.[].databaseId')

if [ -z "$run" ]; then
  echo '::error::CI has not passed for this commit.' >&2
  exit 1
fi
echo "run=$run"
