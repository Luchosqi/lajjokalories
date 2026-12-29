BEGIN;
CREATE TABLE body_measurements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 date date NOT NULL CHECK (date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
 source text NOT NULL CHECK(length(trim(source)) BETWEEN 1 AND 100),
 waist_cm double precision CHECK(waist_cm > 0 AND waist_cm <= 500),
 body_fat_pct double precision CHECK(body_fat_pct > 0 AND body_fat_pct < 100),
 muscle_kg double precision CHECK(muscle_kg > 0 AND muscle_kg <= 500),
 visceral_fat double precision CHECK(visceral_fat BETWEEN 0 AND 100),
 CHECK(num_nonnulls(waist_cm,body_fat_pct,muscle_kg,visceral_fat)>0)
);
CREATE INDEX measurements_by_user_date ON body_measurements(user_id,date,id);
COMMIT;
