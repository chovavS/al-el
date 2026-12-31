# F1 Fantasy (web)

The F1 Fantasy league (unit 899373) as a Next.js app that runs on **Vercel**,
with a Postgres database. It replaces the JSP/Servlet version, which needs a JVM
and a servlet container that Vercel cannot run; that version is still in the
repository under `backend/src/` for reference.

## What it does

- **Accounts** — register, sign in, sign out. Passwords are PBKDF2-HMAC-SHA256
  (`pbkdf2_sha256$iterations$salt$key`), the same format as the Java version, so
  hashes copied from the old database keep working.
- **Predictions** — pick the driver for each of the top 10 positions, separately
  for qualifying and for the race. A prediction is replaced as a whole inside one
  transaction.
- **Points** — exact position 10, one place off 5, two places off 2, otherwise 0.
  Re-scoring a race adds only the difference, so it is safe to run twice.
- **Leaderboard** — Top 10, also as JSON at `/api/leaderboard`.
- **Admin** — driver roster, race calendar and status, official results by hand
  or imported from the free Jolpica F1 API, and the scoring run.

## Stack

Next.js 15 (App Router, Server Components and Server Actions), TypeScript,
`pg`, Postgres (Neon on Vercel), plain CSS. No client-side JavaScript is needed:
every form is a server action.

## Local development

```bash
cd frontend
bun install
cp .env.example .env.local      # then edit DATABASE_URL and AUTH_SECRET
bun run db:load                 # schema + seed, no psql needed
bun run dev                     # http://127.0.0.1:3000
```

`npm install` and `npm run dev` work identically if you prefer npm.

Make yourself an administrator after registering, then sign out and back in:

```sql
UPDATE users SET is_admin = TRUE WHERE username = 'your_username';
```

## Checks

```bash
bun run typecheck     # tsc --noEmit
bun run build         # production build
bun run verify:db     # data layer against an in-process Postgres (PGlite)
```

`verify:db` runs the real queries, transactions and scoring rules against
PGlite, so it needs no database server.

## Deploying to Vercel

1. Create a free **Neon** database and copy its **pooled** connection string
   (the `-pooler` host, with `?sslmode=require`).
2. Load the schema once (this resets the data):
   ```bash
   DATABASE_URL="<pooled Neon URL with ?sslmode=require>" bun run db:load
   ```
3. On Vercel: **New Project** → import the repository → set **Root Directory**
   to `frontend`. The framework is detected as Next.js; no build settings to change.
4. Add the environment variables:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the pooled Neon connection string |
   | `AUTH_SECRET` | a long random string (`openssl rand -base64 32`) |

5. Deploy, register, promote your account with the SQL above, and sign out and
   back in so the admin flag is picked up.

Framework and build details: Next.js App Router, Node.js runtime (the `pg`
driver needs TCP, so do not switch the routes to the Edge runtime).

## Layout

```
frontend/
  db/schema.sql, db/seed.sql   Postgres schema and starting data
  scripts/verify-db.ts         data-layer verification against PGlite
  src/backend/                 server code: database, session, password, validation, scoring, F1 API
  src/backend/data/            every SQL query, one module per entity
  src/backend/actions/         server actions used by the forms
  src/frontend/                UI components
  src/app/                     pages and /api/leaderboard (Next.js routes)
```
