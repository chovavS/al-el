-- F1 Fantasy - sample data to start from.
-- Run after schema.sql:  mysql -u root -p f1_fantasy < database/sample-data.sql
--
-- The roster can be edited from the admin screen. Keep the full official
-- spelling: the API import matches results by this name.

INSERT INTO drivers (full_name, team, car_number, image_url) VALUES
    ('Max Verstappen',     'Red Bull Racing', 1,  NULL),
    ('Yuki Tsunoda',       'Red Bull Racing', 22, NULL),
    ('Lando Norris',       'McLaren',         4,  NULL),
    ('Oscar Piastri',      'McLaren',         81, NULL),
    ('Charles Leclerc',    'Ferrari',         16, NULL),
    ('Lewis Hamilton',     'Ferrari',         44, NULL),
    ('George Russell',     'Mercedes',        63, NULL),
    ('Kimi Antonelli',     'Mercedes',        12, NULL),
    ('Fernando Alonso',    'Aston Martin',    14, NULL),
    ('Lance Stroll',       'Aston Martin',    18, NULL),
    ('Pierre Gasly',       'Alpine',          10, NULL),
    ('Franco Colapinto',   'Alpine',          43, NULL),
    ('Nico Hulkenberg',    'Kick Sauber',     27, NULL),
    ('Gabriel Bortoleto',  'Kick Sauber',     5,  NULL),
    ('Alexander Albon',    'Williams',        23, NULL),
    ('Carlos Sainz',       'Williams',        55, NULL),
    ('Isack Hadjar',       'Racing Bulls',    6,  NULL),
    ('Liam Lawson',        'Racing Bulls',    30, NULL),
    ('Esteban Ocon',       'Haas',            31, NULL),
    ('Oliver Bearman',     'Haas',            87, NULL);

INSERT INTO races (track_name, qualifying_date, race_date, status) VALUES
    ('Bahrain International Circuit', '2026-03-06 15:00:00', '2026-03-08 17:00:00', 'OPEN'),
    ('Jeddah Corniche Circuit',       '2026-03-13 15:00:00', '2026-03-15 17:00:00', 'OPEN');

-- Promote your own account to administrator after registering it in the UI:
-- UPDATE users SET is_admin = TRUE WHERE username = 'your_username';
