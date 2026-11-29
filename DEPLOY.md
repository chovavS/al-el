# Deploying F1 Fantasy

This app is a JSP/Servlet application on Tomcat, so it needs a host that runs a
JVM and a servlet container. **Vercel, Netlify and Cloudflare Pages cannot host
it** — they run static files and Node/Python/Go functions, not Tomcat, and JSPs
are compiled on the server. The supported free path is a Render Docker web
service plus a MySQL-compatible database (TiDB Cloud Starter).

## 1. Create the database (TiDB Cloud Starter, free)

Create a Starter cluster, open **Connect**, and keep the host, port (4000), user
and password. The user is prefixed (for example `3Xk9...root`) — use it exactly.
TiDB requires TLS.

## 2. Load the schema once

Run from the repository root. `schema.sql` creates the `f1_fantasy` database and
its tables, and starts with `DROP TABLE IF EXISTS`, so it resets the data: run it
only once, on a fresh cluster.

```bash
mysql -h <tidb-host> -P 4000 -u '<tidb-user>' -p --ssl-mode=REQUIRED < database/schema.sql
mysql -h <tidb-host> -P 4000 -u '<tidb-user>' -p --ssl-mode=REQUIRED f1_fantasy < database/sample-data.sql
```

## 3. Create the Render Blueprint

1. Render Dashboard → **New** → **Blueprint**.
2. Select the `chovavS/al-el` repository; Render reads `render.yaml`
   (free Docker service, `Dockerfile` at the repo root, health check `/login`,
   region Frankfurt).
3. Enter the three variables (`sync: false` in `render.yaml`, so they stay out
   of git):

   | Variable | Value |
   | --- | --- |
   | `DB_URL` | `jdbc:mysql://<tidb-host>:4000/f1_fantasy?sslMode=REQUIRED&serverTimezone=UTC&characterEncoding=UTF-8` |
   | `DB_USERNAME` | the prefixed TiDB user |
   | `DB_PASSWORD` | the TiDB password |

4. Apply. Render builds the `Dockerfile` (Maven build → Tomcat 10.1 on JDK 17)
   and serves the WAR as the root context.

## 4. Register and become an admin

Open the `onrender.com` URL — the first request after a deploy or an idle period
takes about a minute, because Tomcat starts and compiles the JSPs. Register an
account, then promote it once in the database:

```bash
mysql -h <tidb-host> -P 4000 -u '<tidb-user>' -p --ssl-mode=REQUIRED f1_fantasy \
  -e "UPDATE users SET is_admin = TRUE WHERE username = '<your-username>';"
```

Sign out and back in: the admin flag is read at login.

## Optional: always-on, no cold starts

The same `docker-compose.yml` runs unchanged on any VM with Docker, for example
an Oracle Cloud Always Free instance:

```bash
docker compose up --build -d
```

That starts Tomcat on port 8080 and a MySQL 8 container that loads
`database/schema.sql` and `database/sample-data.sql` on first start.

## Notes

- Free Render services sleep after 15 minutes idle; the next request is slow but
  correct. 512 MB is enough for Tomcat, with little headroom.
- `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` override `app.properties`, so the
  same WAR runs locally and on Render without a rebuild.
- The app deletes a race's predictions and official results explicitly, so it
  behaves the same on TiDB, which does not enforce foreign keys.
