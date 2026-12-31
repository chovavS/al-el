-- F1 Fantasy - relational schema (unit 899373)
-- MySQL 8.0 / MariaDB 10.5+
-- Run once:  mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS f1_fantasy
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE f1_fantasy;

DROP TABLE IF EXISTS official_results;
DROP TABLE IF EXISTS predictions;
DROP TABLE IF EXISTS races;
DROP TABLE IF EXISTS drivers;
DROP TABLE IF EXISTS users;

-- 1. Users -------------------------------------------------------------
CREATE TABLE users (
    user_id       INT           NOT NULL AUTO_INCREMENT,
    username      VARCHAR(50)   NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,      -- PBKDF2, never the raw password
    email         VARCHAR(120)  NOT NULL,
    total_points  INT           NOT NULL DEFAULT 0,
    is_admin      BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email)
) ENGINE = InnoDB;

-- 2. Drivers -----------------------------------------------------------
CREATE TABLE drivers (
    driver_id   INT          NOT NULL AUTO_INCREMENT,
    full_name   VARCHAR(80)  NOT NULL,
    team        VARCHAR(80)  NOT NULL,
    car_number  INT          NOT NULL,
    image_url   VARCHAR(255) NULL,
    PRIMARY KEY (driver_id),
    UNIQUE KEY uq_drivers_name (full_name)
) ENGINE = InnoDB;

-- 3. Races -------------------------------------------------------------
CREATE TABLE races (
    race_id         INT         NOT NULL AUTO_INCREMENT,
    track_name      VARCHAR(120) NOT NULL,
    qualifying_date DATETIME    NOT NULL,
    race_date       DATETIME    NOT NULL,
    status          ENUM('OPEN', 'CLOSED', 'FINISHED') NOT NULL DEFAULT 'OPEN',
    PRIMARY KEY (race_id)
) ENGINE = InnoDB;

-- 4. Predictions (one row per user / race / session / position) --------
CREATE TABLE predictions (
    prediction_id      INT NOT NULL AUTO_INCREMENT,
    user_id            INT NOT NULL,
    race_id            INT NOT NULL,
    driver_id          INT NOT NULL,
    session_type       ENUM('QUALIFYING', 'RACE') NOT NULL,
    predicted_position TINYINT NOT NULL,
    points_earned      INT NOT NULL DEFAULT 0,
    PRIMARY KEY (prediction_id),
    UNIQUE KEY uq_predictions_user_race_session_pos (user_id, race_id, session_type, predicted_position),
    KEY idx_predictions_race (race_id, session_type),
    CONSTRAINT fk_predictions_user   FOREIGN KEY (user_id)   REFERENCES users (user_id)     ON DELETE CASCADE,
    CONSTRAINT fk_predictions_race   FOREIGN KEY (race_id)   REFERENCES races (race_id)     ON DELETE CASCADE,
    CONSTRAINT fk_predictions_driver FOREIGN KEY (driver_id) REFERENCES drivers (driver_id),
    CONSTRAINT chk_predictions_position CHECK (predicted_position BETWEEN 1 AND 10)
) ENGINE = InnoDB;

-- 5. Official results (the "truth" the predictions are scored against) -
CREATE TABLE official_results (
    result_id      INT NOT NULL AUTO_INCREMENT,
    race_id        INT NOT NULL,
    driver_id      INT NOT NULL,
    session_type   ENUM('QUALIFYING', 'RACE') NOT NULL,
    actual_position TINYINT NOT NULL,
    PRIMARY KEY (result_id),
    UNIQUE KEY uq_results_race_session_pos (race_id, session_type, actual_position),
    CONSTRAINT fk_results_race   FOREIGN KEY (race_id)   REFERENCES races (race_id)     ON DELETE CASCADE,
    CONSTRAINT fk_results_driver FOREIGN KEY (driver_id) REFERENCES drivers (driver_id),
    CONSTRAINT chk_results_position CHECK (actual_position BETWEEN 1 AND 10)
) ENGINE = InnoDB;
