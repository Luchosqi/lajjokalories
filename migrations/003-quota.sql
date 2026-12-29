BEGIN;

CREATE TABLE vision_budget (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  spent numeric NOT NULL DEFAULT 0 CHECK (spent >= 0),
  reserved numeric NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  requests bigint NOT NULL DEFAULT 0 CHECK (requests >= 0)
);
INSERT INTO vision_budget DEFAULT VALUES;

CREATE TABLE vision_daily (
  user_id text COLLATE "C" NOT NULL,
  day date NOT NULL,
  used smallint NOT NULL CHECK (used BETWEEN 0 AND 10),
  PRIMARY KEY (user_id, day)
);

CREATE TABLE vision_pending (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text COLLATE "C" NOT NULL,
  day date NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  FOREIGN KEY (user_id, day) REFERENCES vision_daily
);

COMMIT;
