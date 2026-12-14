#!/usr/bin/env bash
# Creates a new migration from prisma/schema.prisma changes in apps/backend
# without applying it, so the SQL can be reviewed first.
# Usage: scripts/prisma-migrate-create.sh <migration_name>
set -euo pipefail

if [ $# -ne 1 ] || ! [[ "$1" =~ ^[a-z0-9_]+$ ]]; then
  echo "Usage: $0 <migration_name>   (lowercase letters, digits, underscores; e.g. add_users)" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR/apps/backend"

pnpm exec prisma migrate dev --create-only --name "$1"
