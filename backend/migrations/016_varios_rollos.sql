CREATE TABLE print_job_filaments (
  job_id      INTEGER NOT NULL REFERENCES print_jobs(id),
  filament_id INTEGER NOT NULL REFERENCES filaments(id),
  grams_used  INTEGER CHECK (grams_used >= 0),
  active      BOOLEAN NOT NULL DEFAULT true, -- impresión en curso
  PRIMARY KEY (job_id, filament_id)
);

-- Un rollo no puede estar en dos impresiones a la vez
CREATE UNIQUE INDEX one_job_per_roll ON print_job_filaments (filament_id) WHERE active;

INSERT INTO print_job_filaments (job_id, filament_id, grams_used, active)
SELECT id, filament_id, grams_used, finished_at IS NULL FROM print_jobs;

ALTER TABLE print_jobs DROP COLUMN filament_id, DROP COLUMN grams_used;