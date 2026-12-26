CREATE TABLE filaments (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  brand            TEXT NOT NULL,
  material         TEXT NOT NULL CHECK (material IN ('PLA', 'PETG')),
  color            TEXT NOT NULL,
  initial_weight   INTEGER NOT NULL CHECK (initial_weight > 0),
  remaining_weight INTEGER NOT NULL CHECK (remaining_weight >= 0),
  price            NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  purchase_date    DATE NOT NULL,
  supplier         TEXT NOT NULL DEFAULT '',
  archived         BOOLEAN NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE filament_movements (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  filament_id     INTEGER NOT NULL REFERENCES filaments(id),
  previous_weight INTEGER NOT NULL,
  new_weight      INTEGER NOT NULL,
  reason          TEXT NOT NULL,
  user_id         INTEGER NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);