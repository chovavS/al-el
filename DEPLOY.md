# Deploying F1 Fantasy

The app now runs on **Vercel**: the deployable project is the Next.js app in
[`frontend/`](frontend/README.md), with a Postgres database (Neon). Vercel cannot
host the older JSP/Servlet version in `backend/src/` — it has no JVM, Tomcat or
JSP compilation — which is why the app was rewritten rather than reconfigured.

## 1. Create the database (Neon, free)

Create a project at neon.tech and copy the **pooled** connection string, which
looks like:

```
postgresql://user:password@ep-xxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

Use the pooled host (the one with `-pooler` in it) with `sslmode=require`, both
for the schema load below and for `DATABASE_URL` on Vercel. Serverless functions
open many short-lived connections, and the pooler is what keeps that from
exhausting the database; without `sslmode=require` the connection is refused.

## 2. Load the schema and seed once

No `psql` client is needed: `db:load` runs `db/schema.sql` and then `db/seed.sql`
through the app's own `pg` driver. Run it from `frontend/` with the Neon URL:

```bash
cd frontend
bun install
DATABASE_URL="<pooled Neon URL with ?sslmode=require>" bun run db:load
```

`schema.sql` drops and recreates the tables, so run this only against a fresh
database. It prints a driver and race count when it finishes. The seed inserts
the 22-driver 2026 grid and the 23-round 2026 calendar (past rounds are seeded
FINISHED, Qatar CLOSED, Abu Dhabi OPEN); the F1 API import matches drivers by their
exact full name, so keep the seed spelling if you use it.

## 3. Create the Vercel project

1. Vercel dashboard → **Add New** → **Project** → import the repository.
2. Set **Root Directory** to `frontend` (the framework is detected as Next.js; leave
   the build and output settings alone). If the Vercel project was created when
   the folder was called `web`, change **Root Directory** to `frontend` in
   Settings → Build and Deployment before the next push.
3. Add the environment variables:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | the same pooled Neon connection string, with `?sslmode=require` |
   | `AUTH_SECRET` | a long random string, e.g. `openssl rand -base64 32` |

4. **Deploy**. Every page is server-rendered, so the build needs no database
   access; the first request after a deployment opens the pool.

## 4. Register and become an admin

Open the deployment URL and register an account. Then promote it with the
script, which uses the same `pg` driver and the same `DATABASE_URL` as the app,
so no `psql` or SQL editor is needed:

```bash
cd frontend
DATABASE_URL="<pooled Neon URL with ?sslmode=require>" bun run make-admin <your-username>
```

It prints `… is now an administrator.` and exits non-zero, naming close matches,
if no account has that exact username. Sign out and back in: the admin flag is
read when the session is created.

The equivalent by hand, from the **SQL Editor** in the Neon console, is:

```sql
UPDATE users SET is_admin = TRUE WHERE username = '<your-username>';
```

## Local runs

```bash
cd frontend
bun install
cp .env.example .env.local   # then put your DATABASE_URL in it
bun run db:load
bun run dev
```

If the page reports that the database is not running or cannot be found, the
message names the problem: `db:load` and `bun run dev` must see the same
`DATABASE_URL`, and the host has to be reachable from this machine.

## The old Java version

`backend/` holds the old Tomcat/MySQL implementation (`backend/src/`,
`backend/Dockerfile`, `backend/docker-compose.yml`, `backend/render.yaml`). It is
kept for reference and is not part of the Vercel deployment; nothing under
`frontend/` reads it.
