ALTER TABLE printers
  DROP COLUMN spare_parts_cost,
  ADD COLUMN purchase_price NUMERIC(12,2) CHECK (purchase_price >= 0);

CREATE TABLE printer_parts (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  printer_id INTEGER NOT NULL REFERENCES printers(id),
  name       TEXT NOT NULL,
  price      NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  life_hours INTEGER NOT NULL CHECK (life_hours > 0)
);