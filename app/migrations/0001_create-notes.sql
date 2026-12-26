-- Up Migration
CREATE TABLE notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  body text NOT NULL CHECK (char_length(body) <= 10000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Supports the newest-first listing, with id as a stable tie-breaker.
CREATE INDEX notes_created_at_id_idx ON notes (created_at DESC, id DESC);

-- Down Migration
DROP TABLE notes;
