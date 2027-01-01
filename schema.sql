SET client_min_messages = warning;

BEGIN;

CREATE TABLE IF NOT EXISTS cats (
  id      text PRIMARY KEY CHECK (id ~ '^[a-z]+$'),
  rarity  text NOT NULL CHECK (rarity IN ('common', 'rare', 'legendary')),
  look    text NOT NULL CHECK (look IN ('light', 'dark'))
);

CREATE TABLE IF NOT EXISTS users (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  google_sub      text NOT NULL UNIQUE,
  email           text NOT NULL,
  name            text,
  time_zone       text NOT NULL DEFAULT 'UTC'
                    -- Postgres reads offsets the opposite way to JavaScript, so a zone has to be a name.
                    CHECK (time_zone ~ '^(UTC|GMT|EST5EDT|CST6CDT|MST7MDT|PST8PDT|[A-Z][A-Za-z_]*(/[A-Za-z0-9_+-]+)+)$'),
  settings        jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(settings) = 'object'),
  worn_cat_id     text,
  profile_cat_id  text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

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

CREATE TABLE IF NOT EXISTS kibble_gifts (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id   integer REFERENCES users (id) ON DELETE CASCADE,
  amount    smallint NOT NULL CHECK (amount BETWEEN 1 AND 10000),
  message   text CHECK (char_length(message) BETWEEN 1 AND 200),
  given_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibble_gifts_user_id_given_at_idx
  ON kibble_gifts (user_id, given_at);

CREATE TABLE IF NOT EXISTS kibble_gift_claims (
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  gift_id     integer NOT NULL REFERENCES kibble_gifts (id),
  claimed_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, gift_id)
);
CREATE INDEX IF NOT EXISTS kibble_gift_claims_gift_id_idx ON kibble_gift_claims (gift_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS challenge_name text
  CHECK (char_length(challenge_name) BETWEEN 1 AND 24 AND challenge_name = btrim(challenge_name));

CREATE TABLE IF NOT EXISTS challenges (
  id                  text PRIMARY KEY CHECK (id ~ '^[a-hjkmnp-z2-9]{10}$'),
  challenger_id       integer NOT NULL,
  challenger_test_id  uuid NOT NULL,
  challenger_speeds   smallint[] NOT NULL CHECK (cardinality(challenger_speeds) > 0 AND 0 <= ALL (challenger_speeds)),
  words               text[] NOT NULL CHECK (cardinality(words) > 0),
  opponent_id         integer REFERENCES users (id) ON DELETE CASCADE,
  opponent_test_id    uuid,
  opponent_speeds     smallint[] CHECK (cardinality(opponent_speeds) > 0 AND 0 <= ALL (opponent_speeds)),
  seen                boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  answered_at         timestamptz,
  FOREIGN KEY (challenger_id, challenger_test_id) REFERENCES tests (user_id, client_id) ON DELETE CASCADE,
  FOREIGN KEY (opponent_id, opponent_test_id) REFERENCES tests (user_id, client_id) ON DELETE CASCADE,
  CONSTRAINT challenges_players_check CHECK (challenger_id <> opponent_id),
  CONSTRAINT challenges_answer_check CHECK (
    num_nulls(opponent_test_id, opponent_speeds, answered_at) = 3
    OR num_nulls(opponent_id, opponent_test_id, opponent_speeds, answered_at) = 0),
  CONSTRAINT challenges_in_time_check CHECK (answered_at - created_at < interval '7 days')
);
CREATE INDEX IF NOT EXISTS challenges_challenger_id_challenger_test_id_idx
  ON challenges (challenger_id, challenger_test_id);
CREATE UNIQUE INDEX IF NOT EXISTS challenges_opponent_id_opponent_test_id_idx
  ON challenges (opponent_id, opponent_test_id);
CREATE UNIQUE INDEX IF NOT EXISTS challenges_open_link_idx
  ON challenges (challenger_id, challenger_test_id) WHERE opponent_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS challenges_open_rematch_idx
  ON challenges (LEAST(challenger_id, opponent_id), GREATEST(challenger_id, opponent_id))
  WHERE opponent_id IS NOT NULL AND answered_at IS NULL;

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
