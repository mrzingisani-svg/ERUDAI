# Supabase backend

MANCI AI can keep using the local SQLite server when Supabase is not configured. That is the default for tests and the local preview.

## Environment

Set these on the server only:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

The service role key must stay on the server. The browser may receive the project URL and anon key from `GET /api/backend` after the server confirms Supabase is configured. AI keys stay server-only either way.

Copy `.env.example` to `.env` if you want a local file. Do not commit `.env` or real keys.

## Apply migrations

1. Create a Supabase project.
2. Open the SQL editor, or use the Supabase CLI.
3. Run `supabase/migrations/202612280001_manciai_backend.sql`.
4. Confirm Row Level Security is enabled on the new tables.
5. Restart `node ./scripts/serve.mjs` with the three Supabase variables set.

If any Supabase variable is missing, the app stays in local mode: username and password accounts, chats, follows, social actions and tutor history continue on SQLite and the browser cache.

## What the migration covers

- Learner profiles linked to `auth.users`
- Channels, groups, direct messages, replies, reactions, pins and attachment metadata
- Markets follow lists
- Social post interactions and curated or saved posts
- Tutor conversations and message history
