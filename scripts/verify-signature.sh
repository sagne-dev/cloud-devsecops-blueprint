#!/usr/bin/env bash
# Checks that this repository's CI workflow built an image file from one commit on main, and
# signed its origin and contents list. Any change to the file makes this fail.
# Usage: verify-signature.sh <image.tar> <full commit SHA>
# Needs the GitHub CLI, signed in.
set -euo pipefail

image="$1"
commit="$2"
repository="${GITHUB_REPOSITORY:-sagne-dev/cloud-devsecops-blueprint}"

for statement in https://slsa.dev/provenance/v1 https://cyclonedx.org/bom; do
  gh attestation verify "$image" \
    --repo "$repository" \
    --signer-workflow "$repository/.github/workflows/ci.yml" \
    --source-ref refs/heads/main \
    --source-digest "$commit" \
    --deny-self-hosted-runners \
    --predicate-type "$statement"
done
