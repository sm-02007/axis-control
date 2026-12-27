import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';

// ::float8 hace que pg devuelva números y no texto
const FIELDS = `id, name, description, price::float8 AS price, material, color,
  availability, estimated_hours::float8 AS estimated_hours, archived`;

const isOptionalNumber = (v: unknown, max: number) =>
  v === null || (typeof v === 'number' && v >= 0 && v <= max);

function parseProduct(body: any) {
  const { name, description = '', price = null, material = null, color = '',
    availability, estimated_hours = null } = body ?? {};

  if ([name, description, color].some((v) => typeof v !== 'string')) return null;
  if (!name.trim() || name.length > 100 || description.length > 1000 || color.length > 100) return null;
  if (![null, 'PLA', 'PETG'].includes(material)) return null;
  if (!['stock', 'encargo'].includes(availability)) return null;
  if (!isOptionalNumber(price, 999999999) || !isOptionalNumber(estimated_hours, 9999)) return null;

  return [name.trim(), description.trim(), price, material, availability, estimated_hours, color.trim()];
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
  const values = parseProduct(req.body);
  if (!values) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `INSERT INTO products (name, description, price, material, availability, estimated_hours, color)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${FIELDS}`,
    values,
  );
  res.status(201).json(rows[0]);
});

productsRouter.put('/:id', async (req, res) => {
  const values = parseProduct(req.body);
  const { archived } = req.body ?? {};
  if (!values || typeof archived !== 'boolean' || !/^\d{1,9}$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const { rows } = await pool.query(
    `UPDATE products SET name = $1, description = $2, price = $3, material = $4,
       availability = $5, estimated_hours = $6, color = $7, archived = $8
     WHERE id = $9 RETURNING ${FIELDS}`,
    [...values, archived, req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(rows[0]);
});