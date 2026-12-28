CREATE TABLE brands (
  id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE UNIQUE INDEX brands_name ON brands (lower(name));

INSERT INTO brands (name)
SELECT DISTINCT ON (lower(trim(brand))) trim(brand) FROM filaments;

ALTER TABLE filaments ADD COLUMN brand_id INTEGER REFERENCES brands(id);
UPDATE filaments f SET brand_id = b.id FROM brands b WHERE lower(b.name) = lower(trim(f.brand));
ALTER TABLE filaments ALTER COLUMN brand_id SET NOT NULL, DROP COLUMN brand;