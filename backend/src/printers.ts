import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';
import { isDate } from './orders.js';

const STATUSES = ['disponible', 'mantenimiento', 'fuera_de_servicio'];
const FIELDS = `id, name, model, status, notes, watts::float8 AS watts, lifetime_hours,
  spare_parts_cost::float8 AS spare_parts_cost, initial_hours::float8 AS initial_hours,
  (initial_hours + COALESCE((SELECT SUM(hours) FROM print_jobs j
    WHERE j.printer_id = printers.id), 0))::float8 AS total_hours`;
const isId = (v: string) => /^\d{1,9}$/.test(v);
const isNumber = (v: unknown, max: number) => typeof v === 'number' && v >= 0 && v <= max;

function parsePrinter(body: any) {
  const { name, model, status, notes = '', watts = null, lifetime_hours = null,
    spare_parts_cost = null, initial_hours = 0 } = body ?? {};
  if ([name, model, notes].some((v) => typeof v !== 'string')) return null;
  if (!name.trim() || !model.trim() || !STATUSES.includes(status)) return null;
  if (name.length > 100 || model.length > 100 || notes.length > 1000) return null;
  if (watts !== null && !isNumber(watts, 9999)) return null;
  if (lifetime_hours !== null &&
      (!Number.isInteger(lifetime_hours) || lifetime_hours < 1 || lifetime_hours > 999999)) return null;
  if (spare_parts_cost !== null && !isNumber(spare_parts_cost, 999999999)) return null;
  if (!isNumber(initial_hours, 999999)) return null;
  return [name.trim(), model.trim(), status, notes.trim(),
    watts, lifetime_hours, spare_parts_cost, initial_hours];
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
    `INSERT INTO printers (name, model, status, notes, watts, lifetime_hours,
       spare_parts_cost, initial_hours)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${FIELDS}`,
    values,
  );
  res.status(201).json(rows[0]);
});

printersRouter.put('/:id', async (req, res) => {
  const values = parsePrinter(req.body);
  if (!values || !isId(req.params.id)) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `UPDATE printers SET name = $1, model = $2, status = $3, notes = $4, watts = $5,
       lifetime_hours = $6, spare_parts_cost = $7, initial_hours = $8
     WHERE id = $9 RETURNING ${FIELDS}`,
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