#!/usr/bin/env bash
# Applies pending migrations in apps/backend/prisma/migrations to the database.
# Uses `migrate deploy`: never resets the database or creates new migrations.
# Usage: scripts/prisma-migrate-apply.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR/apps/backend"

pnpm exec prisma migrate deploy
pnpm exec prisma generate
