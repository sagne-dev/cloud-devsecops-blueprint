#!/usr/bin/env bash
# Checks formatting, validates and tests all Terraform code. Needs no AWS account:
# the tests use a mocked provider and backends are not initialized.
# Works on Linux, macOS and Git Bash for Windows.
set -euo pipefail

cd "$(dirname "$0")/../terraform"

# Share one copy of the large AWS provider between directories.
export TF_PLUGIN_CACHE_DIR="${TF_PLUGIN_CACHE_DIR:-$HOME/.terraform.d/plugin-cache}"
mkdir -p "$TF_PLUGIN_CACHE_DIR"

# Keep working files, which include the provider, out of synced project folders.
data_root="$HOME/.terraform-data/cloud-devsecops"

terraform fmt -check -recursive -diff

# Two environments with the same state file would overwrite each other's resources.
for directory in environments/*/; do
  name="$(basename "$directory")"
  if ! grep -Eq "^ *key += \"$name/terraform.tfstate\"$" "$directory/backend.tf"; then
    echo "$directory/backend.tf must use the state key $name/terraform.tfstate" >&2
    exit 1
  fi
done

for directory in bootstrap modules/*/ environments/*/; do
  directory="${directory%/}"
  echo "== $directory"
  export TF_DATA_DIR="$data_root/$directory"
  terraform -chdir="$directory" init -backend=false -input=false >/dev/null
  terraform -chdir="$directory" validate
  terraform -chdir="$directory" test
done
