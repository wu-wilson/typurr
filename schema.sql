-- Typurr: the Postgres 18 schema and the 40 cats. Only signed in players are kept, so every row belongs to a Google account.
-- Apply with: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f schema.sql
-- Idempotent, so launch.sh applies it on every start. Changes after launch are added here as idempotent statements.
-- A later CREATE INDEX CONCURRENTLY can't run in a transaction, so it goes after COMMIT, sent as a statement of its own.
-- An account's kibble isn't stored. It's 20 x its tests that earned - 100 x its cats from the shop, counted from two indexes.
-- Limits mirror server/src/constants.ts: 20 kibble a test, 5 that earn a day, 100 a box, 3 starters, 8 seats, 300 wpm, 500 raw.

SET client_min_messages = warning;

BEGIN;

-- The cast, with what the box roll needs. Names, art and colors ship with the client.
CREATE TABLE IF NOT EXISTS cats (
  id      text PRIMARY KEY CHECK (id ~ '^[a-z]+$'),             -- miso, as in the art file names
  rarity  text NOT NULL CHECK (rarity IN ('common', 'rare', 'legendary')),
  look    text NOT NULL CHECK (look IN ('light', 'dark'))       -- the look's background, so starters vary
);

CREATE TABLE IF NOT EXISTS users (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  google_sub      text NOT NULL UNIQUE,
  email           text NOT NULL,
  name            text,                                         -- Google's given_name, or its name when there's none
  -- The kibble day ends at this zone's midnight. The check takes an Area/Location name, UTC, GMT or one of the four
  -- US zones with digits in their names. Offsets like +05:00 are refused, since Postgres reads them the opposite way
  -- to JavaScript. Whether Postgres knows the zone is the server's check, so this one never depends on tz data.
  time_zone       text NOT NULL DEFAULT 'UTC'
                    CHECK (time_zone ~ '^(UTC|GMT|EST5EDT|CST6CDT|MST7MDT|PST8PDT|[A-Z][A-Za-z_]*(/[A-Za-z0-9_+-]+)+)$'),
  settings        jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(settings) = 'object'),   -- only the choices made
  worn_cat_id     text,                                         -- the coat that themes the site, one the account has
  profile_cat_id  text                                          -- the profile picture, the worn cat while NULL
);

-- Only the token's SHA-256 is stored, so a copy of the database can't sign anyone in.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL                                -- slides out once a day while the player visits
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);         -- the account delete's cascade
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);   -- the cleanup cron

-- One row per account and cat, so a box never holds a cat you already have. A cat with no starter slot came from the shop.
CREATE TABLE IF NOT EXISTS user_cats (
  user_id       integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  cat_id        text NOT NULL REFERENCES cats (id),             -- no index needed: cats are never deleted
  starter_slot  smallint CHECK (starter_slot BETWEEN 1 AND 3),   -- which starter box, NULL for a shop cat
  request_id    uuid NOT NULL,                                  -- the box's idempotency key, so a retry returns this cat
  out_slot      smallint CHECK (out_slot BETWEEN 1 AND 8),      -- the cat's seat in the cafe, NULL when home
  met_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, cat_id),
  UNIQUE (user_id, starter_slot),
  UNIQUE (user_id, request_id),
  UNIQUE (user_id, out_slot)
);

-- The worn and profile cats must be cats the account has. users and user_cats reference each other, so these keys are
-- added once both tables exist. Deleting an account removes both rows in the one statement, which these keys allow.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_worn_cat_fkey') THEN
    ALTER TABLE users ADD CONSTRAINT users_worn_cat_fkey FOREIGN KEY (id, worn_cat_id) REFERENCES user_cats (user_id, cat_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_profile_cat_fkey') THEN
    ALTER TABLE users ADD CONSTRAINT users_profile_cat_fkey FOREIGN KEY (id, profile_cat_id) REFERENCES user_cats (user_id, cat_id);
  END IF;
END
$$;

-- Every saved test, keyed by the id the browser made, so a retried save after a lost answer saves once. A test that
-- earned carries its local day and which of that day's five it was.
CREATE TABLE IF NOT EXISTS tests (
  user_id          integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  client_id        uuid NOT NULL,
  mode             text NOT NULL,
  length           smallint NOT NULL,                      -- seconds or words
  punctuation      boolean NOT NULL,
  numbers          boolean NOT NULL,
  word_list        text NOT NULL CHECK (word_list IN ('english')),
  cat_id           text,                                   -- the cat worn while typing
  finished_at      timestamptz NOT NULL DEFAULT now(),     -- the server's clock, since a test saves as it ends
  duration_ms      integer NOT NULL CHECK (duration_ms > 0),
  correct_chars    integer NOT NULL CHECK (correct_chars >= 0),
  incorrect_chars  integer NOT NULL CHECK (incorrect_chars >= 0),
  extra_chars      integer NOT NULL CHECK (extra_chars >= 0),
  missed_chars     integer NOT NULL CHECK (missed_chars >= 0),
  wpm              numeric(5, 2) NOT NULL CHECK (wpm BETWEEN 0 AND 300),
  raw_wpm          numeric(5, 2) NOT NULL CHECK (raw_wpm BETWEEN 0 AND 500),
  accuracy         numeric(5, 2) NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  consistency      numeric(5, 2) NOT NULL CHECK (consistency BETWEEN 0 AND 100),
  key_counts       jsonb NOT NULL CHECK (jsonb_typeof(key_counts) = 'object'),  -- {"e": [presses, misses]}
  earn_date        date,
  earn_slot        smallint CHECK (earn_slot BETWEEN 1 AND 5),
  was_best         boolean NOT NULL,                       -- a new best when saved, so a retry returns the same result
  PRIMARY KEY (user_id, client_id),
  FOREIGN KEY (user_id, cat_id) REFERENCES user_cats (user_id, cat_id),   -- a cat leaves only with its account and tests
  CONSTRAINT tests_mode_length_check CHECK (
    (mode = 'time' AND length IN (15, 30, 60)) OR (mode = 'words' AND length IN (10, 25, 50, 100))),
  -- An earning day is within a day of UTC, so moving zones can't earn more than a day or two of extra kibble.
  CONSTRAINT tests_earn_date_earn_slot_check CHECK ((earn_date IS NULL) = (earn_slot IS NULL) AND (earn_date IS NULL
    OR earn_date BETWEEN (finished_at AT TIME ZONE 'UTC')::date - 1 AND (finished_at AT TIME ZONE 'UTC')::date + 1))
);
CREATE UNIQUE INDEX IF NOT EXISTS tests_user_id_earn_date_earn_slot_idx
  ON tests (user_id, earn_date, earn_slot) WHERE earn_date IS NOT NULL;   -- five tests a day earn, and the balance counts them
CREATE INDEX IF NOT EXISTS tests_user_id_mode_length_punctuation_numbers_finished_at_idx   -- stats, bests, time typed
  ON tests (user_id, mode, length, punctuation, numbers, finished_at) INCLUDE (wpm, duration_ms);
CREATE INDEX IF NOT EXISTS tests_user_id_cat_id_idx
  ON tests (user_id, cat_id) INCLUDE (wpm);   -- a cat's page, and the foreign key's check in an account delete

INSERT INTO cats (id, rarity, look) VALUES
  ('miso', 'common', 'light'), ('biscuit', 'common', 'light'), ('pepper', 'common', 'light'),
  ('tofu', 'common', 'light'), ('mochi', 'common', 'light'), ('sesame', 'common', 'light'),
  ('pumpkin', 'common', 'light'), ('bean', 'common', 'light'), ('clover', 'common', 'light'),
  ('waffle', 'common', 'light'), ('butter', 'common', 'light'), ('churro', 'common', 'light'),
  ('pickle', 'common', 'light'), ('dumpling', 'common', 'light'), ('peaches', 'common', 'light'),
  ('soot', 'common', 'dark'), ('olive', 'common', 'dark'), ('inky', 'common', 'dark'), ('pip', 'common', 'dark'),
  ('maple', 'common', 'dark'), ('purl', 'common', 'dark'),
  ('juniper', 'rare', 'light'), ('fig', 'rare', 'light'), ('noodle', 'rare', 'light'), ('taro', 'rare', 'light'),
  ('marble', 'rare', 'light'), ('catnip', 'rare', 'light'), ('pita', 'rare', 'light'), ('boba', 'rare', 'light'),
  ('nutmeg', 'rare', 'light'), ('yuzu', 'rare', 'light'), ('hazel', 'rare', 'light'), ('sage', 'rare', 'dark'),
  ('duchess', 'legendary', 'light'), ('naru', 'legendary', 'light'), ('sasu', 'legendary', 'light'),
  ('ember', 'legendary', 'dark'), ('comet', 'legendary', 'dark'), ('laurel', 'legendary', 'dark'),
  ('admiral', 'legendary', 'dark')
ON CONFLICT (id) DO UPDATE SET rarity = EXCLUDED.rarity, look = EXCLUDED.look
  WHERE (cats.rarity, cats.look) IS DISTINCT FROM (EXCLUDED.rarity, EXCLUDED.look);

COMMIT;
