import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';
import { transaction } from './orders.js';

const FIELDS = `id, name, description, price::float8 AS price, material, color_mode,
  ARRAY(SELECT color_id FROM product_colors pc WHERE pc.product_id = products.id) AS color_ids,
  availability, estimated_hours::float8 AS estimated_hours, archived`;

const isOptionalNumber = (v: unknown, max: number) =>
  v === null || (typeof v === 'number' && v >= 0 && v <= max);
const isId = (v: any) => Number.isInteger(v) && v > 0 && v <= 999999999;

function parseProduct(body: any) {
  const { name, description = '', price = null, material = null, availability,
    estimated_hours = null, color_mode = 'fijos', color_ids = [] } = body ?? {};

  if (typeof name !== 'string' || typeof description !== 'string') return null;
  if (!name.trim() || name.length > 100 || description.length > 1000) return null;
  if (![null, 'PLA', 'PETG'].includes(material)) return null;
  if (!['stock', 'encargo'].includes(availability)) return null;
  if (!['eleccion', 'fijos'].includes(color_mode)) return null;
  if (!Array.isArray(color_ids) || color_ids.length > 50 || !color_ids.every(isId)) return null;
  if (!isOptionalNumber(price, 999999999) || !isOptionalNumber(estimated_hours, 9999)) return null;

  return {
    values: [name.trim(), description.trim(), price, material, availability, estimated_hours, color_mode],
    colorIds: [...new Set(color_ids)],
  };
}

export const productsRouter = Router();
productsRouter.use(requireAuth, requireRole('admin', 'ventas'));

productsRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${FIELDS} FROM products
     WHERE archived = $1 AND strpos(lower(name), lower($2)) > 0
     ORDER BY name`,
    [req.query.archived === 'true', String(req.query.search ?? '')],
  );
  res.json(rows);
});

productsRouter.post('/', async (req, res) => {
  const data = parseProduct(req.body);
  if (!data) return res.status(400).json({ error: 'Datos inválidos' });

  await transaction(async (db) => {
    const { rows } = await db.query(
      `INSERT INTO products (name, description, price, material, availability, estimated_hours, color_mode)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      data.values,
    );
    await db.query(
      'INSERT INTO product_colors (product_id, color_id) SELECT $1::int, unnest($2::int[])',
      [rows[0].id, data.colorIds],
    );
  });
  res.status(204).end();
});

productsRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const data = parseProduct(req.body);
  const { archived } = req.body ?? {};
  if (!data || typeof archived !== 'boolean' || !/^\d{1,9}$/.test(id)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const found = await transaction(async (db) => {
    const { rowCount } = await db.query(
      `UPDATE products SET name = $1, description = $2, price = $3, material = $4,
         availability = $5, estimated_hours = $6, color_mode = $7, archived = $8 WHERE id = $9`,
      [...data.values, archived, id],
    );
    if (!rowCount) return false;

    await db.query('DELETE FROM product_colors WHERE product_id = $1', [id]);
    await db.query(
      'INSERT INTO product_colors (product_id, color_id) SELECT $1::int, unnest($2::int[])',
      [id, data.colorIds],
    );
    return true;
  });

  if (!found) return res.status(404).json({ error: 'Producto no encontrado' });
  res.status(204).end();
});