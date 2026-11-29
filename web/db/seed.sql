-- F1 Fantasy - the 2026 grid and the 2026 calendar.
--   bun run db:load        (from web/; it runs schema.sql first, then this file)
-- Keep the official spelling: the F1 API import matches results by this name.
--
-- Drivers: the 22-driver, 11-team 2026 entry list, with the numbers they race
-- under this season (Norris carries #1 as reigning champion, Verstappen is back
-- on #3). Hülkenberg and Pérez keep their accents; the import ignores them.
-- Antonelli is seeded as 'Andrea Kimi Antonelli' because that is the name the
-- API reports for him.
--
-- Races: the 23-round 2026 calendar, all times UTC. The Saudi Arabian Grand
-- Prix was cancelled and the Bahrain Grand Prix moved from Sakhir to Sepang in
-- October, so neither the April Bahrain date nor Jeddah appears below.

INSERT INTO drivers (full_name, team, car_number, image_url) VALUES
    ('Lando Norris',        'McLaren',         1,  NULL),
    ('Oscar Piastri',       'McLaren',         81, NULL),
    ('Charles Leclerc',     'Ferrari',         16, NULL),
    ('Lewis Hamilton',      'Ferrari',         44, NULL),
    ('Max Verstappen',      'Red Bull Racing', 3,  NULL),
    ('Isack Hadjar',        'Red Bull Racing', 6,  NULL),
    ('George Russell',      'Mercedes',        63, NULL),
    ('Andrea Kimi Antonelli', 'Mercedes',      12, NULL),
    ('Fernando Alonso',     'Aston Martin',    14, NULL),
    ('Lance Stroll',        'Aston Martin',    18, NULL),
    ('Pierre Gasly',        'Alpine',          10, NULL),
    ('Franco Colapinto',    'Alpine',          43, NULL),
    ('Esteban Ocon',        'Haas F1 Team',    31, NULL),
    ('Oliver Bearman',      'Haas F1 Team',    87, NULL),
    ('Liam Lawson',         'Racing Bulls',    30, NULL),
    ('Arvid Lindblad',      'Racing Bulls',    41, NULL),
    ('Alexander Albon',     'Williams',        23, NULL),
    ('Carlos Sainz',        'Williams',        55, NULL),
    ('Nico Hülkenberg',     'Audi',            27, NULL),
    ('Gabriel Bortoleto',   'Audi',            5,  NULL),
    ('Sergio Pérez',        'Cadillac',        11, NULL),
    ('Valtteri Bottas',     'Cadillac',        77, NULL);

-- Status is a snapshot: rounds already run are FINISHED, Qatar is CLOSED
-- (its qualifying is done) and Abu Dhabi is the one still open for predictions.
-- Admins change these on /admin/races as the season moves on.
INSERT INTO races (track_name, qualifying_date, race_date, status) VALUES
    ('Albert Park Grand Prix Circuit',  '2026-03-07 05:00:00+00', '2026-03-08 04:00:00+00', 'FINISHED'),
    ('Shanghai International Circuit',  '2026-03-14 07:00:00+00', '2026-03-15 07:00:00+00', 'FINISHED'),
    ('Suzuka Circuit',                  '2026-03-28 06:00:00+00', '2026-03-29 05:00:00+00', 'FINISHED'),
    ('Miami International Autodrome',   '2026-05-02 20:00:00+00', '2026-05-03 17:00:00+00', 'FINISHED'),
    ('Circuit Gilles-Villeneuve',       '2026-05-23 20:00:00+00', '2026-05-24 20:00:00+00', 'FINISHED'),
    ('Circuit de Monaco',               '2026-06-06 14:00:00+00', '2026-06-07 13:00:00+00', 'FINISHED'),
    ('Circuit de Barcelona-Catalunya',  '2026-06-13 14:00:00+00', '2026-06-14 13:00:00+00', 'FINISHED'),
    ('Red Bull Ring',                   '2026-06-27 14:00:00+00', '2026-06-28 13:00:00+00', 'FINISHED'),
    ('Silverstone Circuit',             '2026-07-04 15:00:00+00', '2026-07-05 14:00:00+00', 'FINISHED'),
    ('Circuit de Spa-Francorchamps',    '2026-07-18 14:00:00+00', '2026-07-19 13:00:00+00', 'FINISHED'),
    ('Hungaroring',                     '2026-07-25 14:00:00+00', '2026-07-26 13:00:00+00', 'FINISHED'),
    ('Circuit Zandvoort',               '2026-08-22 14:00:00+00', '2026-08-23 13:00:00+00', 'FINISHED'),
    ('Autodromo Nazionale Monza',       '2026-09-05 14:00:00+00', '2026-09-06 13:00:00+00', 'FINISHED'),
    ('Madring',                         '2026-09-12 14:00:00+00', '2026-09-13 13:00:00+00', 'FINISHED'),
    ('Baku City Circuit',               '2026-09-25 12:00:00+00', '2026-09-26 11:00:00+00', 'FINISHED'),
    ('Sepang International Circuit',    '2026-10-03 08:00:00+00', '2026-10-04 07:00:00+00', 'FINISHED'),
    ('Marina Bay Street Circuit',       '2026-10-10 13:00:00+00', '2026-10-11 12:00:00+00', 'FINISHED'),
    ('Circuit of the Americas',         '2026-10-24 21:00:00+00', '2026-10-25 20:00:00+00', 'FINISHED'),
    ('Autódromo Hermanos Rodríguez',    '2026-10-31 21:00:00+00', '2026-11-01 20:00:00+00', 'FINISHED'),
    ('Autódromo José Carlos Pace',      '2026-11-07 18:00:00+00', '2026-11-08 17:00:00+00', 'FINISHED'),
    ('Las Vegas Strip Circuit',         '2026-11-21 04:00:00+00', '2026-11-22 04:00:00+00', 'FINISHED'),
    ('Lusail International Circuit',    '2026-11-28 18:00:00+00', '2026-11-29 16:00:00+00', 'CLOSED'),
    ('Yas Marina Circuit',              '2026-12-05 14:00:00+00', '2026-12-06 13:00:00+00', 'OPEN');

-- Promote your own account to administrator after registering in the UI:
-- UPDATE users SET is_admin = TRUE WHERE username = 'your_username';
