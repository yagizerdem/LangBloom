#!/usr/bin/env bash
# Initializes Prisma (PostgreSQL) in apps/backend.
# Output path is relative to prisma/schema.prisma -> apps/backend/src/generated/prisma
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/apps/backend"

if [ -d "$BACKEND_DIR/prisma" ]; then
  echo "Prisma is already initialized: $BACKEND_DIR/prisma exists." >&2
  exit 1
fi

cd "$BACKEND_DIR"
pnpm prisma init --datasource-provider postgresql --output ../src/generated/prisma
