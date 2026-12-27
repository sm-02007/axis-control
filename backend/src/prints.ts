import { Router, type ErrorRequestHandler } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';
import { transaction } from './orders.js';

const isId = (v: any) => Number.isInteger(v) && v > 0 && v <= 999999999;

export const printsRouter = Router();
printsRouter.use(requireAuth, requireRole('admin', 'produccion'));

printsRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT j.id, j.description, j.order_id, j.started_at, j.finished_at,
       j.grams_used, j.result, j.notes, p.name AS printer,
       f.material || ' ' || c.name || ' (' || f.brand || ')' AS filament
     FROM print_jobs j
     JOIN printers p ON p.id = j.printer_id
     JOIN filaments f ON f.id = j.filament_id
      JOIN colors c ON c.id = f.color_id
     ORDER BY (j.finished_at IS NULL) DESC, j.id DESC
     LIMIT 100`,
  );
  res.json(rows);
});

// Solo lo que se puede elegir al iniciar una impresión
printsRouter.get('/options', async (_req, res) => {
  const printers = await pool.query(
    `SELECT id, name FROM printers p WHERE status = 'disponible'
     AND NOT EXISTS (SELECT 1 FROM print_jobs j WHERE j.printer_id = p.id AND j.finished_at IS NULL)
     ORDER BY name`,
  );
  const filaments = await pool.query(
    `SELECT f.id, f.brand, f.material, c.name AS color, f.remaining_weight
     FROM filaments f JOIN colors c ON c.id = f.color_id
     WHERE NOT f.archived AND f.remaining_weight > 0
     AND NOT EXISTS (SELECT 1 FROM print_jobs j WHERE j.filament_id = f.id AND j.finished_at IS NULL)
     ORDER BY f.material, c.name`,
  );
  const orders = await pool.query(
    `SELECT o.id, c.name AS client_name FROM orders o JOIN clients c ON c.id = o.client_id
     WHERE o.status IN ('confirmado', 'en_produccion') ORDER BY o.id`,
  );
  res.json({ printers: printers.rows, filaments: filaments.rows, orders: orders.rows });
});

printsRouter.post('/', async (req, res) => {
  const { printer_id, filament_id, order_id = null, description } = req.body ?? {};
  if (!isId(printer_id) || !isId(filament_id) || (order_id !== null && !isId(order_id)) ||
      typeof description !== 'string' || !description.trim() || description.length > 200) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const { rows } = await pool.query(
    `INSERT INTO print_jobs (printer_id, filament_id, order_id, description, started_by)
     SELECT p.id, f.id, $3::int, $4::text, $5::int
     FROM printers p, filaments f
     WHERE p.id = $1 AND p.status = 'disponible'
       AND f.id = $2 AND NOT f.archived AND f.remaining_weight > 0
       AND ($3::int IS NULL OR EXISTS (SELECT 1 FROM orders
             WHERE id = $3::int AND status IN ('confirmado', 'en_produccion')))
     RETURNING id`,
    [printer_id, filament_id, order_id, description.trim(), res.locals.user.id],
  );
  if (!rows[0]) return res.status(409).json({ error: 'Impresora, rollo o pedido no disponible' });
  res.status(201).json(rows[0]);
});

printsRouter.post('/:id/finish', async (req, res) => {
  const { id } = req.params;
  const { grams_used, hours, result, notes = '' } = req.body ?? {};
  if (typeof hours !== 'number' || hours < 0 || hours > 1000) {
    return res.status(400).json({ error: 'Horas inválidas' });
  }
  if (!/^\d{1,9}$/.test(id) || !Number.isInteger(grams_used) || grams_used < 0 ||
      grams_used > 10000 || !['correcta', 'rechazada', 'fallida'].includes(result) ||
      typeof notes !== 'string' || notes.length > 1000) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const found = await transaction(async (db) => {
    const job = await db.query(
      'SELECT filament_id FROM print_jobs WHERE id = $1 AND finished_at IS NULL FOR UPDATE',
      [id],
    );
    if (!job.rows[0]) return false;

    const filamentId = job.rows[0].filament_id;
    const filament = await db.query(
      'SELECT remaining_weight FROM filaments WHERE id = $1 FOR UPDATE',
      [filamentId],
    );
    const previous = filament.rows[0].remaining_weight;
    const remaining = Math.max(0, previous - grams_used);

    await db.query(
      `UPDATE print_jobs SET finished_at = now(), finished_by = $1,
         grams_used = $2, result = $3, notes = $4, hours = $6 WHERE id = $5`,
      [res.locals.user.id, grams_used, result, notes.trim(), id, hours],
    );
    await db.query('UPDATE filaments SET remaining_weight = $1 WHERE id = $2', [remaining, filamentId]);
    await db.query(
      `INSERT INTO filament_movements (filament_id, previous_weight, new_weight, reason, user_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [filamentId, previous, remaining, `Impresión #${id}`, res.locals.user.id],
    );
    return true;
  });

  if (!found) return res.status(409).json({ error: 'La impresión no existe o ya finalizó' });
  res.status(204).end();
});

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error.code !== '23505') return next(error);
  res.status(409).json({ error: 'La impresora o el rollo ya están en uso' });
};
printsRouter.use(handleError);