import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';
import { isDate, transaction } from './orders.js';

const FIELDS = `id, brand_id, (SELECT name FROM brands WHERE brands.id = brand_id) AS brand, material, color_id, (SELECT name FROM colors WHERE colors.id = color_id) AS color,
  (SELECT hex FROM colors WHERE colors.id = color_id) AS hex,
  initial_weight, remaining_weight,
  price::float8 AS price, to_char(purchase_date, 'YYYY-MM-DD') AS purchase_date,
  supplier, archived,
  EXISTS (SELECT 1 FROM filament_movements m WHERE m.filament_id = filaments.id) AS has_movements`;

const isId = (v: string) => /^\d{1,9}$/.test(v);
const isWeight = (v: any, min: number) => Number.isInteger(v) && v >= min && v <= 10000;

function parseFilament(body: any) {
  const { brand_id, material, color_id, initial_weight, price, purchase_date, supplier = '' } = body ?? {};
  if (![brand_id, color_id].every((v) => Number.isInteger(v) && v > 0 && v <= 999999999)) return null;
  if (!['PLA', 'PETG'].includes(material)) return null;
  if (typeof supplier !== 'string' || supplier.length > 100) return null;
  if (!isWeight(initial_weight, 1) || !isDate(purchase_date)) return null;
  if (typeof price !== 'number' || price < 0 || price > 999999999) return null;
  return [brand_id, material, color_id, initial_weight, price, purchase_date, supplier.trim()];
}

export const filamentsRouter = Router();
filamentsRouter.use(requireAuth, requireRole('admin', 'produccion'));

filamentsRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${FIELDS} FROM filaments WHERE archived = $1 ORDER BY material, color, id`,
    [req.query.archived === 'true'],
  );
  res.json(rows);
});

filamentsRouter.post('/', async (req, res) => {
  const values = parseFilament(req.body);
  const quantity = req.body?.quantity ?? 1;
  if (!values || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  // Crea un registro por cada rollo físico
  await pool.query(
    `INSERT INTO filaments (brand_id, material, color_id, initial_weight, remaining_weight,
       price, purchase_date, supplier)
     SELECT $1::int, $2::text, $3::int, $4::int, $4::int, $5::numeric, $6::date, $7::text
     FROM generate_series(1, $8::int)`,
    [...values, quantity],
  );
  res.status(204).end();
});

filamentsRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const values = parseFilament(req.body);
  const { archived } = req.body ?? {};
  if (!values || typeof archived !== 'boolean' || !isId(id)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const error = await transaction(async (db) => {
    const { rows } = await db.query(
      'SELECT initial_weight, price::float8 AS price FROM filaments WHERE id = $1 FOR UPDATE',
      [id],
    );
    if (!rows[0]) return 'Rollo no encontrado';

    const moved = await db.query(
      'SELECT 1 FROM filament_movements WHERE filament_id = $1 LIMIT 1',
      [id],
    );
    const used = moved.rows.length > 0;
    if (used && (rows[0].initial_weight !== req.body.initial_weight || rows[0].price !== req.body.price)) {
      return 'El rollo tiene movimientos: no se puede cambiar peso inicial ni precio';
    }

    await db.query(
      `UPDATE filaments SET brand = $1, material = $2, color_id = $3, initial_weight = $4,
         price = $5, purchase_date = $6, supplier = $7, archived = $8,
         remaining_weight = CASE WHEN $9 THEN remaining_weight ELSE $4 END
       WHERE id = $10`,
      [...values, archived, used, id],
    );
  });

  if (error) return res.status(409).json({ error });
  res.status(204).end();
});

filamentsRouter.get('/:id/movements', async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `SELECT m.id, m.previous_weight, m.new_weight, m.reason, m.created_at, u.username
     FROM filament_movements m JOIN users u ON u.id = m.user_id
     WHERE m.filament_id = $1 ORDER BY m.id DESC`,
    [req.params.id],
  );
  res.json(rows);
});

filamentsRouter.post('/:id/movements', async (req, res) => {
  const { id } = req.params;
  const { new_weight, reason } = req.body ?? {};
  if (!isId(id) || !isWeight(new_weight, 0) || typeof reason !== 'string' ||
      !reason.trim() || reason.length > 200) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const found = await transaction(async (db) => {
    const { rows } = await db.query(
      'SELECT remaining_weight FROM filaments WHERE id = $1 FOR UPDATE',
      [id],
    );
    if (!rows[0]) return false;

    await db.query('UPDATE filaments SET remaining_weight = $1 WHERE id = $2', [new_weight, id]);
    await db.query(
      `INSERT INTO filament_movements (filament_id, previous_weight, new_weight, reason, user_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, rows[0].remaining_weight, new_weight, reason.trim(), res.locals.user.id],
    );
    return true;
  });

  if (!found) return res.status(404).json({ error: 'Rollo no encontrado' });
  res.status(204).end();
});