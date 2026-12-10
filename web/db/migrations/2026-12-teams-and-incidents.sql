-- Adds team (constructor) predictions and driver incidents to a database that
-- already holds data. Run it once from web/:
--   psql "$DATABASE_URL" -f db/migrations/2026-12-teams-and-incidents.sql
-- Nothing here drops a table or changes a row that already exists.

BEGIN;

ALTER TABLE predictions
    ADD COLUMN IF NOT EXISTS penalty_points integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS team_predictions (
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

CREATE TABLE IF NOT EXISTS driver_incidents (
    incident_id  serial      PRIMARY KEY,
    race_id      integer     NOT NULL REFERENCES races (race_id) ON DELETE CASCADE,
    driver_id    integer     NOT NULL REFERENCES drivers (driver_id),
    session_type varchar(12) NOT NULL CHECK (session_type IN ('QUALIFYING', 'RACE')),
    kind         varchar(10) NOT NULL CHECK (kind IN ('COLLISION', 'PENALTY')),
    UNIQUE (race_id, driver_id, session_type, kind)
);

COMMIT;
