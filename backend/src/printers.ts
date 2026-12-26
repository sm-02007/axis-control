import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';
import { isDate } from './orders.js';

const STATUSES = ['disponible', 'mantenimiento', 'fuera_de_servicio'];
const FIELDS = 'id, name, model, status, notes';
const isId = (v: string) => /^\d{1,9}$/.test(v);

function parsePrinter(body: any) {
  const { name, model, status, notes = '' } = body ?? {};
  if ([name, model, notes].some((v) => typeof v !== 'string')) return null;
  if (!name.trim() || !model.trim() || !STATUSES.includes(status)) return null;
  if (name.length > 100 || model.length > 100 || notes.length > 1000) return null;
  return [name.trim(), model.trim(), status, notes.trim()];
}

export const printersRouter = Router();
printersRouter.use(requireAuth, requireRole('admin', 'produccion'));

printersRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${FIELDS} FROM printers ORDER BY name`);
  res.json(rows);
});

printersRouter.post('/', async (req, res) => {
  const values = parsePrinter(req.body);
  if (!values) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `INSERT INTO printers (name, model, status, notes)
     VALUES ($1, $2, $3, $4) RETURNING ${FIELDS}`,
    values,
  );
  res.status(201).json(rows[0]);
});

printersRouter.put('/:id', async (req, res) => {
  const values = parsePrinter(req.body);
  if (!values || !isId(req.params.id)) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `UPDATE printers SET name = $1, model = $2, status = $3, notes = $4
     WHERE id = $5 RETURNING ${FIELDS}`,
    [...values, req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ error: 'Impresora no encontrada' });
  res.json(rows[0]);
});

printersRouter.get('/:id/maintenance', async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `SELECT m.id, to_char(m.date, 'YYYY-MM-DD') AS date, m.description, u.username
     FROM printer_maintenance m JOIN users u ON u.id = m.user_id
     WHERE m.printer_id = $1 ORDER BY m.date DESC, m.id DESC`,
    [req.params.id],
  );
  res.json(rows);
});

printersRouter.post('/:id/maintenance', async (req, res) => {
  const { date, description } = req.body ?? {};
  if (!isId(req.params.id) || !isDate(date) || typeof description !== 'string' ||
      !description.trim() || description.length > 500) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const { rowCount } = await pool.query(
    `INSERT INTO printer_maintenance (printer_id, date, description, user_id)
     SELECT id, $2, $3, $4 FROM printers WHERE id = $1`,
    [req.params.id, date, description.trim(), res.locals.user.id],
  );
  if (!rowCount) return res.status(404).json({ error: 'Impresora no encontrada' });
  res.status(204).end();
});