# F1 Fantasy

A Formula 1 prediction league built for unit 899373: players guess the top 10 of
the qualifying session and of the race, the leaderboard keeps their points.

## Repository layout

- `frontend/` — the Next.js site that runs on Vercel with a Postgres database
  (Neon). Its own README is [`frontend/README.md`](frontend/README.md), and the
  deployment steps are in [`DEPLOY.md`](DEPLOY.md).
- `backend/` — the older Java 17 / JSP / Servlet / MySQL application, kept for
  reference. The rest of this README describes it.

Java 17 | JSP / Jakarta Servlets 6 | JDBC | MySQL | Maven WAR, deployed on Tomcat 10.1+.

## What the application does

| Screen | URL | Who |
| --- | --- | --- |
| Sign in / register | `/login`, `/register` | everyone |
| Dashboard (calendar, points, current picks) | `/dashboard` | signed-in player |
| Top-10 prediction form | `/predict?raceId=1&session=RACE` | signed-in player |
| Leaderboard | `/leaderboard`, JSON at `/api/leaderboard` | everyone |
| Race calendar administration | `/admin/races` | admin |
| Official results + scoring | `/admin/results` | admin |
| Driver roster | `/admin/drivers` | admin |

Scoring (single place: `utilities/ScoringRules`): exact position 10 points,
one place off 5, two places off 2, otherwise 0. Re-scoring a race is safe
because only the difference is added to the player's total.

## Project layout

```
frontend/                    Next.js site (Vercel + Postgres), see frontend/README.md
backend/                     this Java/Tomcat application
  database/
    schema.sql               five tables: users, drivers, races, predictions, official_results
    sample-data.sql          a starting roster and two race weekends
  src/main/java/com/f1fantasy/
    configuration/           typed settings, read once from app.properties
    models/                  User, Driver, Race, Prediction, OfficialResult, enums
    datatransferobjects/     what travels to the views: SessionUser, PositionSlot, reports
    dataaccessobjects/       DAO interfaces (the contracts)
      jdbc/                  PreparedStatement implementations
    database/                ConnectionProvider interface + DriverManager implementation
    services/                business rules: auth, predictions, scoring, leaderboard, import
    f1api/                   F1ResultsProvider port + Jolpica HTTP client
    utilities/               password hashing, input validation, scoring table
    exceptions/              typed failures instead of generic RuntimeException
    weblayer/
      applicationcontext/    composition root built at startup
      filters/               encoding, login guard, admin guard
      servlets/              one servlet per screen, all extending BaseServlet
  src/main/webapp/
    WEB-INF/web.xml          filter order, session cookie, error pages
    WEB-INF/jspviews/        JSP views (not reachable by URL), includes/ shared header and footer
    javascripts/             client-side form help (the server validates again)
    stylesheets/             one stylesheet for every page
```

Dependencies point inwards only: servlet -> service -> DAO interface -> JDBC.
Nothing in `models`, `services` or `utilities` imports `jakarta.servlet`.

## Running it

1. Create the database:
   ```bash
   mysql -u root -p < backend/database/schema.sql
   mysql -u root -p f1_fantasy < backend/database/sample-data.sql
   ```
2. Set your credentials in `backend/src/main/resources/app.properties`
   (`db.url`, `db.username`, `db.password`).
3. Build:
   ```bash
   cd backend && mvn clean package
   ```
4. Deploy `backend/target/f1fantasy.war` to Tomcat 10.1+ and open
   `http://localhost:8080/f1fantasy/`.
5. Register a player, then promote it to admin:
   ```sql
   UPDATE users SET is_admin = TRUE WHERE username = 'your_username';
   ```
   Sign in again to see the admin links.

## Why the code looks like this

Each rule of the course guide maps to a visible decision:

* **Meaningful names** - `predictedPosition`, `qualifyingDate`, `pointsEarned`;
  no `x`, `temp` or `data2`. Folder names are spelled out (`dataaccessobjects`,
  `datatransferobjects`, `weblayer`).
* **Static typing** - enums for `RaceStatus` and `SessionType`,
  `LocalDateTime` instead of strings, typed DTOs instead of `Map<String, Object>`.
* **Explicit error handling** - `ValidationException` (user input),
  `AuthenticationException` (login), `DataAccessException` (SQL), `ApiException`
  (external API). Nothing is swallowed, every `catch` either reacts or rethrows.
* **Short functions** - each method does one step; `ScoringService.scoreRace`
  is twelve lines plus two small helpers.
* **Encapsulation / composition** - private final fields, no setters, and
  services that hold a DAO field instead of extending it.
* **SRP / DIP** - one reason to change per class; services depend on the
  `UserDao` and `ConnectionProvider` interfaces, not on `JdbcUserDao` or `DriverManager`.
  `ApplicationContextFactory` is the single place naming an implementation.
* **Design patterns** - Repository (`dataaccessobjects`), Factory
  (`ApplicationContextFactory`), DTO (`datatransferobjects`), and a Port/Adapter
  for the F1 API (`F1ResultsProvider` + `JolpicaF1Client`).
* **Modularity** - packages by topic, no cycles: the web layer knows the
  services, services know the DAOs, DAOs know the database package.
* **Front/back separation** - the JSP displays and posts; every rule (open race,
  unique positions, valid driver, admin rights) is enforced on the server. Client
  JavaScript only improves the experience.
* **DTOs** - `SessionUser` keeps the password hash out of the session, views get
  `PredictionView`/`LeaderboardEntry`, and `/api/leaderboard` serialises DTOs only.
* **SQL injection** - every statement is a `PreparedStatement` with bound
  parameters; no string concatenation of user input.
