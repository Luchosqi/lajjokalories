BEGIN;

CREATE TABLE tracking_profiles (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200 AND name ~ '[^[:space:]]'),
  kcal double precision NOT NULL CHECK (kcal > 0 AND kcal < 'Infinity'),
  protein double precision NOT NULL CHECK (protein >= 0 AND protein < 'Infinity'),
  carbs double precision NOT NULL CHECK (carbs >= 0 AND carbs < 'Infinity'),
  fat double precision NOT NULL CHECK (fat >= 0 AND fat < 'Infinity'),
  height_cm double precision NOT NULL CHECK (height_cm > 0 AND height_cm < 'Infinity'),
  target_kg double precision NOT NULL CHECK (target_kg > 0 AND target_kg < 'Infinity')
);

CREATE TABLE tracking_water (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  date date NOT NULL CHECK (date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
  water_ml integer NOT NULL CHECK (water_ml >= 0),
  PRIMARY KEY (user_id, date)
);

CREATE TABLE tracking_favorites (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200 AND name ~ '[^[:space:]]'),
  kcal double precision NOT NULL CHECK (kcal >= 0 AND kcal < 'Infinity'),
  protein double precision NOT NULL CHECK (protein >= 0 AND protein < 'Infinity'),
  carbs double precision NOT NULL CHECK (carbs >= 0 AND carbs < 'Infinity'),
  fat double precision NOT NULL CHECK (fat >= 0 AND fat < 'Infinity')
);

CREATE INDEX tracking_favorites_by_owner ON tracking_favorites (user_id, name, id);

COMMIT;
