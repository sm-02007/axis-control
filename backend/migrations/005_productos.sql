CREATE TABLE products (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  price           NUMERIC(12,2) CHECK (price >= 0),
  material        TEXT CHECK (material IN ('PLA', 'PETG')),
  availability    TEXT NOT NULL CHECK (availability IN ('stock', 'encargo')),
  estimated_hours NUMERIC(6,2) CHECK (estimated_hours >= 0),
  archived        BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);