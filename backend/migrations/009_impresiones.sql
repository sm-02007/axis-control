CREATE TABLE print_jobs (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  printer_id  INTEGER NOT NULL REFERENCES printers(id),
  filament_id INTEGER NOT NULL REFERENCES filaments(id),
  order_id    INTEGER REFERENCES orders(id),
  description TEXT NOT NULL,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_by  INTEGER NOT NULL REFERENCES users(id),
  finished_at TIMESTAMPTZ,
  finished_by INTEGER REFERENCES users(id),
  grams_used  INTEGER CHECK (grams_used >= 0),
  result      TEXT CHECK (result IN ('correcta', 'rechazada', 'fallida')),
  notes       TEXT NOT NULL DEFAULT ''
);

-- Una sola impresión en curso por impresora y por rollo
CREATE UNIQUE INDEX one_job_per_printer ON print_jobs (printer_id) WHERE finished_at IS NULL;
CREATE UNIQUE INDEX one_job_per_filament ON print_jobs (filament_id) WHERE finished_at IS NULL;