#!/usr/bin/env bash
# Run each line after replacing placeholders. Never commit real values.
set -euo pipefail
echo "Set Worker secrets (interactive):"
echo "  npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY"
echo "  npx wrangler secret put ADMIN_PASSWORD"
echo "  npx wrangler secret put ADMIN_SESSION_SECRET"
echo "  npx wrangler secret put CRON_SECRET"
echo "  npx wrangler secret put RESEND_API_KEY   # or SMTP_* via dashboard"
echo "See docs/PRODUCTION-CHECKLIST.md"