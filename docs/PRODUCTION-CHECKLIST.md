# Production checklist (Pho Ta — Cloudflare + Supabase)

Use after deploy to **https://pho-ta.duydichdanh.workers.dev** or your custom domain.

## 1. Cloudflare Worker secrets (required)

Set in **Workers → pho-ta → Settings → Variables and secrets** (or `npx wrangler secret put <NAME>`):

| Secret | Purpose |
|--------|---------|
| `SUPABASE_SERVICE_ROLE_KEY` | Server database access (bypasses RLS) — **required** before tightening RLS |
| `ADMIN_PASSWORD` | Strong staff password (not `123456`) |
| `ADMIN_SESSION_SECRET` | 16+ random chars — signs admin cookies |
| `CRON_SECRET` | `openssl rand -hex 32` — protects `/api/cron/reminders` |
| `RESEND_API_KEY` *or* `SMTP_*` | Guest + staff booking emails |
| `STAFF_NOTIFICATION_EMAIL` | Comma-separated inboxes (default: Photafinchley@gmail.com + v.tran64@yahoo.com.uk) |

Optional: `TWILIO_*`, `OPENAI_API_KEY`, email overrides.

Public vars are in `wrangler.jsonc` (`NEXT_PUBLIC_*`).

## 2. Supabase

1. Schema applied (`setup-complete.sql` or `npm run supabase:push --remote`).
2. After **`SUPABASE_SERVICE_ROLE_KEY`** is on the Worker, apply:
   - `supabase/migrations/20251128210000_rls_service_role_only.sql`  
   - Or: `npm run supabase:push --remote` when that migration is in the repo.

## 3. GitHub Actions auto-deploy

Repository secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID` (`4554ebaf04a945bb2314a40821b1b3fe`)

## 4. Domain (www.photarestaurants.com)

Wix nameservers → Cloudflare:

- `dina.ns.cloudflare.com`
- `jack.ns.cloudflare.com`

See [CLOUDFLARE.md](./CLOUDFLARE.md). Until then, share the **workers.dev** book link.

## 5. Vercel

Disconnect the Vercel GitHub integration for this repo (optional). Ignore failing **Vercel** PR checks.

## 6. Verify

```bash
curl -s https://pho-ta.duydichdanh.workers.dev/api/health | jq
npm run test-db
# Book: POST /api/bookings or /book UI
```

`productionReady` should be `true` when email, SMS, cron, and service role are configured.

## 7. Security hygiene

Revoke any API tokens (Cloudflare, Supabase) that were ever pasted in chat or email. Create new tokens for CI only.