-- F1 Fantasy - Postgres schema (unit 899373).
-- Run once against the Vercel/Neon database:
--   bun run db:load        (from web/; it runs this file, then db/seed.sql)
-- This file resets the data, so run it only on a fresh database.
-- An existing database is upgraded instead with db/migrations/*.sql.

DROP TABLE IF EXISTS driver_incidents CASCADE;
DROP TABLE IF EXISTS team_predictions CASCADE;
DROP TABLE IF EXISTS official_results CASCADE;
DROP TABLE IF EXISTS predictions CASCADE;
DROP TABLE IF EXISTS races CASCADE;
DROP TABLE IF EXISTS drivers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users ---------------------------------------------------------------
CREATE TABLE users (
    user_id       serial        PRIMARY KEY,
    username      varchar(50)   NOT NULL UNIQUE,
    password_hash varchar(255)  NOT NULL,             -- PBKDF2, never the raw password
    email         varchar(120)  NOT NULL UNIQUE,
    total_points  integer       NOT NULL DEFAULT 0,
    is_admin      boolean       NOT NULL DEFAULT false,
    created_at    timestamptz   NOT NULL DEFAULT now()
);

-- Usernames are compared without regard to case, so "Alice" and "alice"
-- cannot both exist and sign-in does not depend on how the name was typed.
CREATE UNIQUE INDEX users_username_lower_key ON users (lower(username));

-- 2. Drivers -------------------------------------------------------------
CREATE TABLE drivers (
    driver_id   serial       PRIMARY KEY,
    full_name   varchar(80)  NOT NULL UNIQUE,
    team        varchar(80)  NOT NULL,
    car_number  integer      NOT NULL,
    image_url   varchar(255)
);

-- 3. Races ---------------------------------------------------------------
CREATE TABLE races (
    race_id         serial       PRIMARY KEY,
    track_name      varchar(120) NOT NULL,
    qualifying_date timestamptz  NOT NULL,
    race_date       timestamptz  NOT NULL,
    status          varchar(10)  NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'CLOSED', 'FINISHED'))
);

-- 4. Predictions (one row per user / race / session / position) ----------
CREATE TABLE predictions (
    prediction_id      serial      PRIMARY KEY,
    user_id            integer     NOT NULL REFERENCES users (user_id)   ON DELETE CASCADE,
    race_id            integer     NOT NULL REFERENCES races (race_id)   ON DELETE CASCADE,
    driver_id          integer     NOT NULL REFERENCES drivers (driver_id),
    session_type       varchar(12) NOT NULL CHECK (session_type IN ('QUALIFYING', 'RACE')),
    predicted_position smallint    NOT NULL CHECK (predicted_position BETWEEN 1 AND 10),
    points_earned      integer     NOT NULL DEFAULT 0,
    penalty_points     integer     NOT NULL DEFAULT 0,
    UNIQUE (user_id, race_id, session_type, predicted_position)
);

CREATE INDEX idx_predictions_race ON predictions (race_id, session_type);

-- 5. Official results (the "truth" the predictions are scored against) ---
CREATE TABLE official_results (
    result_id       serial      PRIMARY KEY,
    race_id         integer     NOT NULL REFERENCES races (race_id) ON DELETE CASCADE,
    driver_id       integer     NOT NULL REFERENCES drivers (driver_id),
    session_type    varchar(12) NOT NULL CHECK (session_type IN ('QUALIFYING', 'RACE')),
    actual_position smallint    NOT NULL CHECK (actual_position BETWEEN 1 AND 10),
    UNIQUE (race_id, session_type, actual_position)
);

-- 6. Team predictions (constructor podium, one row per user / race / session / place)
-- The team is a name, not a row of its own: the roster already says which
-- driver races for which team, and the team can change between seasons.
CREATE TABLE team_predictions (
    team_prediction_id serial      PRIMARY KEY,
    user_id            integer     NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    race_id            integer     NOT NULL REFERENCES races (race_id) ON DELETE CASCADE,
    session_type       varchar(12) NOT NULL CHECK (session_type IN ('QUALIFYING', 'RACE')),
    predicted_position smallint    NOT NULL CHECK (predicted_position BETWEEN 1 AND 3),
    team               varchar(80) NOT NULL,
    points_earned      integer     NOT NULL DEFAULT 0,
    UNIQUE (user_id, race_id, session_type, predicted_position),
    UNIQUE (user_id, race_id, session_type, team)
);

-- 7. Incidents (a collision or a steward penalty for one driver in one session)
CREATE TABLE driver_incidents (
    incident_id  serial      PRIMARY KEY,
    race_id      integer     NOT NULL REFERENCES races (race_id) ON DELETE CASCADE,
    driver_id    integer     NOT NULL REFERENCES drivers (driver_id),
    session_type varchar(12) NOT NULL CHECK (session_type IN ('QUALIFYING', 'RACE')),
    kind         varchar(10) NOT NULL CHECK (kind IN ('COLLISION', 'PENALTY')),
    UNIQUE (race_id, driver_id, session_type, kind)
);
