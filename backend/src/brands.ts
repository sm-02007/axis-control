import { Router, type ErrorRequestHandler } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';

function parseName(body: any) {
  const { name } = body ?? {};
  if (typeof name !== 'string' || !name.trim() || name.length > 100) return null;
  return name.trim();
}

export const brandsRouter = Router();
brandsRouter.use(requireAuth, requireRole('admin', 'produccion'));

brandsRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT b.id, b.name, COUNT(f.id)::int AS rolls
     FROM brands b LEFT JOIN filaments f ON f.brand_id = b.id AND NOT f.archived
     GROUP BY b.id ORDER BY lower(b.name)`,
  );
  res.json(rows);
});

brandsRouter.post('/', async (req, res) => {
  const name = parseName(req.body);
  if (!name) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query('INSERT INTO brands (name) VALUES ($1) RETURNING id', [name]);
  res.status(201).json(rows[0]);
});

brandsRouter.put('/:id', async (req, res) => {
  const id = String(req.params.id);
  const name = parseName(req.body);
  if (!name || !/^\d{1,9}$/.test(id)) return res.status(400).json({ error: 'Datos inválidos' });

  await pool.query('UPDATE brands SET name = $1 WHERE id = $2', [name, id]);
  res.status(204).end();
});

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error.code !== '23505') return next(error);
  res.status(409).json({ error: 'Ya existe una marca con ese nombre' });
};
brandsRouter.use(handleError);