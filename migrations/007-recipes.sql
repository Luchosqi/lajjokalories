BEGIN;

CREATE TABLE recipes (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 200 AND name ~ '[^[:space:]]'),
  servings integer NOT NULL CHECK (servings > 0),
  ingredients jsonb NOT NULL CHECK (
    jsonb_typeof(ingredients) = 'array' AND jsonb_array_length(ingredients) BETWEEN 1 AND 100
  )
);

CREATE INDEX recipes_by_owner ON recipes (user_id, name, id);

COMMIT;
