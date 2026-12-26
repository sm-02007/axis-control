CREATE TABLE printers (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       TEXT NOT NULL,
  model      TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'disponible'
    CHECK (status IN ('disponible', 'mantenimiento', 'fuera_de_servicio')),
  notes      TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE printer_maintenance (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  printer_id  INTEGER NOT NULL REFERENCES printers(id),
  date        DATE NOT NULL,
  description TEXT NOT NULL,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);                                  