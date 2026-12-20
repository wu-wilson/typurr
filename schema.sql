-- Typurr's Postgres 18 schema and its 50 cats. A guest keeps nothing here, only a signed in Google account does.
-- It's idempotent, so launch.sh applies it on every start, and a later change is added here the same way.

SET client_min_messages = warning;

BEGIN;

-- The 50 cats and what a box needs to roll one. Their names, art and colors ship with the client.
CREATE TABLE IF NOT EXISTS cats (
  id      text PRIMARY KEY CHECK (id ~ '^[a-z]+$'),
  rarity  text NOT NULL CHECK (rarity IN ('common', 'rare', 'legendary')),
  look    text NOT NULL CHECK (look IN ('light', 'dark'))
);

-- One row per Google account. Its kibble day ends at midnight in time_zone, which has to be a name like
-- America/New_York, since Postgres reads offsets the opposite way to JavaScript. The worn and profile cats must be cats
-- the account has unlocked, and those keys are added further down, once user_cats exists.
CREATE TABLE IF NOT EXISTS users (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  google_sub      text NOT NULL UNIQUE,
  email           text NOT NULL,
  name            text,
  time_zone       text NOT NULL DEFAULT 'UTC'
                    CHECK (time_zone ~ '^(UTC|GMT|EST5EDT|CST6CDT|MST7MDT|PST8PDT|[A-Z][A-Za-z_]*(/[A-Za-z0-9_+-]+)+)$'),
  settings        jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(settings) = 'object'),
  worn_cat_id     text,
  profile_cat_id  text,
  created_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- A signed in browser. Only its token's SHA-256 is stored, so a copy of the database can't sign anyone in, and the
-- session's expiry slides forward once a day while its player keeps visiting.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

-- The cats each account has unlocked, one row each, so a box never holds a cat you already have. A starter cat keeps
-- its box's slot, a cat in the cafe keeps its seat, and request_id lets a retried box hand back the same cat.
CREATE TABLE IF NOT EXISTS user_cats (
  user_id       integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  cat_id        text NOT NULL REFERENCES cats (id),
  starter_slot  smallint CHECK (starter_slot BETWEEN 1 AND 3),
  request_id    uuid NOT NULL,
  out_slot      smallint CHECK (out_slot BETWEEN 1 AND 8),
  met_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, cat_id),
  UNIQUE (user_id, starter_slot),
  UNIQUE (user_id, request_id),
  UNIQUE (user_id, out_slot)
);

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

-- Every saved test, keyed by the id the browser gave it, so a save retried after a lost answer still lands once. A test
-- that earned kibble records its local day and which of that day's five it was, and that day stays within a day of UTC.
CREATE TABLE IF NOT EXISTS tests (
  user_id          integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  client_id        uuid NOT NULL,
  mode             text NOT NULL,
  length           smallint NOT NULL,
  punctuation      boolean NOT NULL,
  numbers          boolean NOT NULL,
  word_list        text NOT NULL CHECK (word_list IN ('english')),
  cat_id           text,
  finished_at      timestamptz NOT NULL DEFAULT now(),
  duration_ms      integer NOT NULL CHECK (duration_ms > 0),
  correct_chars    integer NOT NULL CHECK (correct_chars >= 0),
  incorrect_chars  integer NOT NULL CHECK (incorrect_chars >= 0),
  extra_chars      integer NOT NULL CHECK (extra_chars >= 0),
  missed_chars     integer NOT NULL CHECK (missed_chars >= 0),
  wpm              numeric(5, 2) NOT NULL CHECK (wpm BETWEEN 0 AND 300),
  raw_wpm          numeric(5, 2) NOT NULL CHECK (raw_wpm BETWEEN 0 AND 500),
  accuracy         numeric(5, 2) NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  consistency      numeric(5, 2) NOT NULL CHECK (consistency BETWEEN 0 AND 100),
  key_counts       jsonb NOT NULL CHECK (jsonb_typeof(key_counts) = 'object'),
  earn_date        date,
  earn_slot        smallint CHECK (earn_slot BETWEEN 1 AND 5),
  was_best         boolean NOT NULL,
  PRIMARY KEY (user_id, client_id),
  FOREIGN KEY (user_id, cat_id) REFERENCES user_cats (user_id, cat_id),
  CONSTRAINT tests_mode_length_check CHECK (
    (mode = 'time' AND length IN (15, 30, 60)) OR (mode = 'words' AND length IN (10, 25, 50, 100))),
  CONSTRAINT tests_earn_date_earn_slot_check CHECK ((earn_date IS NULL) = (earn_slot IS NULL) AND (earn_date IS NULL
    OR earn_date BETWEEN (finished_at AT TIME ZONE 'UTC')::date - 1 AND (finished_at AT TIME ZONE 'UTC')::date + 1))
);
CREATE UNIQUE INDEX IF NOT EXISTS tests_user_id_earn_date_earn_slot_idx
  ON tests (user_id, earn_date, earn_slot) WHERE earn_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS tests_user_id_mode_length_punctuation_numbers_finished_at_idx
  ON tests (user_id, mode, length, punctuation, numbers, finished_at) INCLUDE (wpm, duration_ms);
CREATE INDEX IF NOT EXISTS tests_user_id_cat_id_idx
  ON tests (user_id, cat_id) INCLUDE (wpm);

-- Kibble given by hand, with an optional message. A gift with no user_id goes to every account that existed when it
-- was given.
CREATE TABLE IF NOT EXISTS kibble_gifts (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id   integer REFERENCES users (id) ON DELETE CASCADE,
  amount    smallint NOT NULL CHECK (amount BETWEEN 1 AND 10000),
  message   text CHECK (char_length(message) BETWEEN 1 AND 200),
  given_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibble_gifts_user_id_given_at_idx
  ON kibble_gifts (user_id, given_at);

-- The gifts each account has claimed. Kibble is never stored but counted from earning tests, these claims and cats
-- from the shop. That's why a claimed gift can't be deleted, since its kibble may already be spent.
CREATE TABLE IF NOT EXISTS kibble_gift_claims (
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  gift_id     integer NOT NULL REFERENCES kibble_gifts (id),
  claimed_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, gift_id)
);
CREATE INDEX IF NOT EXISTS kibble_gift_claims_gift_id_idx ON kibble_gift_claims (gift_id);

INSERT INTO cats (id, rarity, look) VALUES
  ('miso', 'common', 'light'), ('biscuit', 'common', 'light'), ('pepper', 'common', 'light'),
  ('tofu', 'common', 'light'), ('mochi', 'common', 'light'), ('sesame', 'common', 'light'),
  ('pumpkin', 'common', 'light'), ('bean', 'common', 'light'), ('clover', 'common', 'light'),
  ('waffle', 'common', 'light'), ('butter', 'common', 'light'), ('churro', 'common', 'light'),
  ('pickle', 'common', 'light'), ('dumpling', 'common', 'light'), ('peaches', 'common', 'light'),
  ('cornbread', 'common', 'light'), ('marshmallow', 'common', 'light'), ('crumble', 'common', 'light'),
  ('taffy', 'common', 'light'), ('paprika', 'common', 'light'),
  ('soot', 'common', 'dark'), ('olive', 'common', 'dark'), ('inky', 'common', 'dark'), ('pip', 'common', 'dark'),
  ('maple', 'common', 'dark'), ('purl', 'common', 'dark'),
  ('juniper', 'rare', 'light'), ('fig', 'rare', 'light'), ('noodle', 'rare', 'light'), ('taro', 'rare', 'light'),
  ('marble', 'rare', 'light'), ('catnip', 'rare', 'light'), ('pita', 'rare', 'light'), ('boba', 'rare', 'light'),
  ('nutmeg', 'rare', 'light'), ('yuzu', 'rare', 'light'), ('hazel', 'rare', 'light'),
  ('webster', 'rare', 'light'), ('moonpie', 'rare', 'light'), ('ruffy', 'rare', 'light'), ('sage', 'rare', 'dark'),
  ('duchess', 'legendary', 'light'), ('naru', 'legendary', 'light'), ('sasu', 'legendary', 'light'),
  ('gogo', 'legendary', 'light'), ('scarecrow', 'legendary', 'light'),
  ('ember', 'legendary', 'dark'), ('comet', 'legendary', 'dark'), ('laurel', 'legendary', 'dark'),
  ('admiral', 'legendary', 'dark')
ON CONFLICT (id) DO UPDATE SET rarity = EXCLUDED.rarity, look = EXCLUDED.look
  WHERE (cats.rarity, cats.look) IS DISTINCT FROM (EXCLUDED.rarity, EXCLUDED.look);

COMMIT;
