# Deploying F1 Fantasy

The app now runs on **Vercel**: the deployable project is the Next.js app in
[`web/`](web/README.md), with a Postgres database (Neon). Vercel cannot host the
older JSP/Servlet version in `src/` — it has no JVM, Tomcat or JSP compilation —
which is why the app was rewritten rather than reconfigured.

## 1. Create the database (Neon, free)

Create a project at neon.tech and copy the **pooled** connection string, which
looks like:

```
postgresql://user:password@ep-xxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

## 2. Load the schema once

Run from the repository root. `schema.sql` drops and recreates the tables, so
run it only against a fresh database.

```bash
psql "<DATABASE_URL>" -f web/db/schema.sql
psql "<DATABASE_URL>" -f web/db/seed.sql
```

The seed inserts the 20-driver roster and two races. The F1 API import matches
drivers by their exact full name, so keep the seed spelling if you use it.

## 3. Create the Vercel project

1. Vercel dashboard → **Add New** → **Project** → import the repository.
2. Set **Root Directory** to `web` (the framework is detected as Next.js; leave
   the build and output settings alone).
3. Add the environment variables:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | the pooled Neon connection string |
   | `AUTH_SECRET` | a long random string, e.g. `openssl rand -base64 32` |

4. **Deploy**. Every page is server-rendered, so the build needs no database
   access; the first request after a deployment opens the pool.

## 4. Register and become an admin

Open the deployment URL, register an account, then promote it once:

```bash
psql "<DATABASE_URL>" -c "UPDATE users SET is_admin = TRUE WHERE username = '<your-username>';"
```

Sign out and back in: the admin flag is read when the session is created.

## Local runs

```bash
cd web
bun install
cp .env.example .env.local
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed.sql
bun run dev
```

## The old Java version

`src/`, `Dockerfile`, `docker-compose.yml` and `render.yaml` still describe the
Tomcat/MySQL implementation. They are kept for reference and are not part of the
Vercel deployment; nothing under `web/` reads them.
