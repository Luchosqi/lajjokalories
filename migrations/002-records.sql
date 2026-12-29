BEGIN;

CREATE TABLE diary_meals (
  id uuid PRIMARY KEY,
  user_id text COLLATE "C" NOT NULL CHECK (user_id ~ '[^[:space:]]'),
  date date NOT NULL CHECK (date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
  time text NOT NULL CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200 AND name ~ '[^[:space:]]'),
  kcal double precision NOT NULL CHECK (kcal >= 0 AND kcal < 'Infinity'),
  protein double precision NOT NULL CHECK (protein >= 0 AND protein < 'Infinity'),
  carbs double precision NOT NULL CHECK (carbs >= 0 AND carbs < 'Infinity'),
  fat double precision NOT NULL CHECK (fat >= 0 AND fat < 'Infinity')
);

CREATE INDEX diary_meals_by_day ON diary_meals (user_id, date, time, id);

CREATE TABLE diary_weights (
  id uuid PRIMARY KEY,
  user_id text COLLATE "C" NOT NULL CHECK (user_id ~ '[^[:space:]]'),
  date date NOT NULL CHECK (date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
  kg double precision NOT NULL CHECK (kg > 0 AND kg < 'Infinity')
);

CREATE INDEX diary_weights_by_user ON diary_weights (user_id, date, id);

COMMIT;
