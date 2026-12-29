BEGIN;

CREATE TABLE wellness_settings (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  age integer NOT NULL CHECK (age BETWEEN 19 AND 78),
  sex text NOT NULL CHECK (sex IN ('M', 'F')),
  pal double precision NOT NULL CHECK (pal BETWEEN 1.4 AND 2.5),
  kg double precision NOT NULL CHECK (kg BETWEEN 30 AND 300),
  cm double precision NOT NULL CHECK (cm BETWEEN 120 AND 230)
);

CREATE TABLE wellness_daily (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  date date NOT NULL CHECK (date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
  active_kcal double precision CHECK (active_kcal BETWEEN 0 AND 20000),
  steps integer CHECK (steps BETWEEN 0 AND 200000),
  sleep_minutes integer CHECK (sleep_minutes BETWEEN 0 AND 1440),
  PRIMARY KEY (user_id, date)
);

CREATE TABLE wellness_connections (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  digest text NOT NULL UNIQUE CHECK (digest ~ '^[0-9a-f]{64}$'),
  window_start timestamptz NOT NULL DEFAULT now(),
  writes integer NOT NULL DEFAULT 0 CHECK (writes BETWEEN 0 AND 60)
);

COMMIT;
