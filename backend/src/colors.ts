import { Router, type ErrorRequestHandler } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';

function parseColor(body: any) {
  const { name, hex } = body ?? {};
  if (typeof name !== 'string' || !name.trim() || name.length > 50 || name.includes(',')) return null;
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
  return [name.trim(), hex];
}

export const colorsRouter = Router();
colorsRouter.use(requireAuth);

// Incluye los gramos disponibles por material
colorsRouter.get('/', requireRole('admin', 'ventas', 'produccion'), async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.name, c.hex,
       COALESCE(SUM(f.remaining_weight) FILTER (WHERE f.material = 'PLA'), 0)::int AS "PLA",
       COALESCE(SUM(f.remaining_weight) FILTER (WHERE f.material = 'PETG'), 0)::int AS "PETG"
     FROM colors c
     LEFT JOIN filaments f ON f.color_id = c.id AND NOT f.archived
     GROUP BY c.id ORDER BY lower(c.name)`,
  );
  res.json(rows);
});

colorsRouter.post('/', requireRole('admin', 'produccion'), async (req, res) => {
  const values = parseColor(req.body);
  if (!values) return res.status(400).json({ error: 'Datos inválidos' });

  await pool.query('INSERT INTO colors (name, hex) VALUES ($1, $2)', values);
  res.status(204).end();
});

colorsRouter.put('/:id', requireRole('admin', 'produccion'), async (req, res) => {
  const id = String(req.params.id);
  const values = parseColor(req.body);
  if (!values || !/^\d{1,9}$/.test(id)) return res.status(400).json({ error: 'Datos inválidos' });

  await pool.query('UPDATE colors SET name = $1, hex = $2 WHERE id = $3', [...values, id]);
  res.status(204).end();
});

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error.code !== '23505') return next(error);
  res.status(409).json({ error: 'Ya existe un color con ese nombre' });
};
colorsRouter.use(handleError);