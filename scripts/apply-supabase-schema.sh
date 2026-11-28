#!/usr/bin/env bash
# Apply booking schema once. Requires psql and DATABASE_URL (never commit the URL).
#
# Supabase → Project Settings → Database → Connection string (URI), replace [YOUR-PASSWORD].
# Example host: db.rabjquyhkddwroxjsdcl.supabase.co
#
#   export DATABASE_URL='postgresql://postgres:****@db.rabjquyhkddwroxjsdcl.supabase.co:5432/postgres'
#   npm run db:setup
#
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is not set."
  echo "Easiest: paste supabase/setup-complete.sql in the Supabase SQL Editor instead."
  echo "  https://supabase.com/dashboard/project/rabjquyhkddwroxjsdcl/sql/new"
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required. Install PostgreSQL client tools or use the SQL Editor in Supabase."
  exit 1
fi

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/setup-complete.sql
echo "✓ Schema applied. Run: npm run test-db"