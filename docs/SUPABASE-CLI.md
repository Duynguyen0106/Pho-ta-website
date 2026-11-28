# Supabase CLI (project `rabjquyhkddwroxjsdcl`)

The repo is initialized for the [Supabase CLI](https://supabase.com/docs/guides/cli). SQL lives in `supabase/migrations/` (generated from `setup-complete.sql`).

## One-time on your machine

1. **Log in** (opens browser, or use a token):

   ```bash
   npx supabase login
   # Or: npx supabase login --token YOUR_ACCESS_TOKEN
   # Token: https://supabase.com/dashboard/account/tokens
   ```

2. **Link** this folder to the hosted project (prompts for database password):

   ```bash
   npx supabase link --project-ref rabjquyhkddwroxjsdcl
   ```

   Or non-interactive:

   ```bash
   export SUPABASE_ACCESS_TOKEN=...   # from dashboard
   export SUPABASE_DB_PASSWORD=...  # Database settings in Supabase
   npx supabase link --project-ref rabjquyhkddwroxjsdcl --password "$SUPABASE_DB_PASSWORD"
   ```

3. **Push schema** to the cloud database:

   ```bash
   npm run supabase:push
   npm run test-db
   ```

## npm scripts

| Script | Command |
|--------|---------|
| `npm run supabase:login` | `supabase login` |
| `npm run supabase:link` | Link to `rabjquyhkddwroxjsdcl` |
| `npm run supabase:push` | Apply `supabase/migrations/` to linked project |
| `npm run db:setup` | `psql $DATABASE_URL -f supabase/setup-complete.sql` (alternative) |

The **website and Cloudflare Worker** do not use the Postgres URI. They use `NEXT_PUBLIC_SUPABASE_URL`, the publishable key, and `SUPABASE_SERVICE_ROLE_KEY` (secret).