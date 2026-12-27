CREATE TABLE colors (
  id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  hex  TEXT NOT NULL DEFAULT '#9CA3AF' CHECK (hex ~ '^#[0-9A-Fa-f]{6}$')
);
CREATE UNIQUE INDEX colors_name ON colors (lower(name));

-- Pasa a la lista los colores ya escritos
INSERT INTO colors (name)
SELECT DISTINCT ON (lower(name)) name FROM (
  SELECT trim(color) AS name FROM filaments
  UNION ALL
  SELECT trim(unnest(string_to_array(color, ','))) FROM products
) t
WHERE name <> '';

ALTER TABLE filaments ADD COLUMN color_id INTEGER REFERENCES colors(id);
UPDATE filaments f SET color_id = c.id FROM colors c WHERE lower(c.name) = lower(trim(f.color));
ALTER TABLE filaments ALTER COLUMN color_id SET NOT NULL, DROP COLUMN color;

CREATE TABLE product_colors (
  product_id INTEGER NOT NULL REFERENCES products(id),
  color_id   INTEGER NOT NULL REFERENCES colors(id),
  PRIMARY KEY (product_id, color_id)
);
INSERT INTO product_colors (product_id, color_id)
SELECT DISTINCT p.id, c.id
FROM products p
CROSS JOIN LATERAL unnest(string_to_array(p.color, ',')) AS part
JOIN colors c ON lower(c.name) = lower(trim(part));

ALTER TABLE products
  DROP COLUMN color,
  ADD COLUMN color_mode TEXT NOT NULL DEFAULT 'fijos' CHECK (color_mode IN ('eleccion', 'fijos')); 