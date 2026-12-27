ALTER TABLE printers
  ADD COLUMN watts            NUMERIC(7,2) CHECK (watts >= 0),
  ADD COLUMN lifetime_hours   INTEGER CHECK (lifetime_hours > 0),
  ADD COLUMN spare_parts_cost NUMERIC(12,2) CHECK (spare_parts_cost >= 0),
  ADD COLUMN initial_hours    NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (initial_hours >= 0);

ALTER TABLE print_jobs ADD COLUMN hours NUMERIC(7,2) CHECK (hours >= 0);

-- Una sola fila de configuración
CREATE TABLE settings (
  id               BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  kwh_price        NUMERIC(12,2) CHECK (kwh_price >= 0),
  error_percent    NUMERIC(5,2) CHECK (error_percent >= 0),
  supplies_percent NUMERIC(5,2) NOT NULL DEFAULT 30 CHECK (supplies_percent >= 0)
);
INSERT INTO settings DEFAULT VALUES;