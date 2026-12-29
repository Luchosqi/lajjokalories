BEGIN;

-- Preserve existing measurements, including intentional manual duplicates.
ALTER TABLE diary_weights ADD COLUMN imported boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX diary_weights_import_once
  ON diary_weights (user_id, date, kg) WHERE imported;

COMMIT;
