ALTER TABLE settings ADD COLUMN hourly_rate NUMERIC(12,2) CHECK (hourly_rate >= 0);

CREATE TABLE calculations (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       TEXT NOT NULL,
  input      JSONB NOT NULL, -- valores usados (quedan congelados)
  result     JSONB NOT NULL,
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);