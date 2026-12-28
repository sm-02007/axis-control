import { Router, type ErrorRequestHandler } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';
import { transaction } from './orders.js';

const isId = (v: any) => Number.isInteger(v) && v > 0 && v <= 999999999;
const isGrams = (v: any) => Number.isInteger(v) && v >= 0 && v <= 10000;

export const printsRouter = Router();
printsRouter.use(requireAuth, requireRole('admin', 'produccion'));

printsRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT j.id, j.description, j.order_id, j.started_at, j.finished_at,
       j.result, j.notes, p.name AS printer,
       (SELECT json_agg(json_build_object(
            'filament_id', f.id,
            'label', f.material || ' ' || c.name || ' (' || b.name || ') #' || f.id,
            'grams_used', jf.grams_used) ORDER BY f.id)
          FROM print_job_filaments jf
          JOIN filaments f ON f.id = jf.filament_id
          JOIN colors c ON c.id = f.color_id
          JOIN brands b ON b.id = f.brand_id
          WHERE jf.job_id = j.id) AS filaments
     FROM print_jobs j
     JOIN printers p ON p.id = j.printer_id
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
    `SELECT f.id, b.name AS brand, f.material, c.name AS color, f.remaining_weight
     FROM filaments f
     JOIN colors c ON c.id = f.color_id
     JOIN brands b ON b.id = f.brand_id
     WHERE NOT f.archived AND f.remaining_weight > 0
     AND NOT EXISTS (SELECT 1 FROM print_job_filaments jf WHERE jf.filament_id = f.id AND jf.active)
     ORDER BY f.material, c.name`,
  );
  const orders = await pool.query(
    `SELECT o.id, c.name AS client_name FROM orders o JOIN clients c ON c.id = o.client_id
     WHERE o.status IN ('confirmado', 'en_produccion') ORDER BY o.id`,
  );
  res.json({ printers: printers.rows, filaments: filaments.rows, orders: orders.rows });
});

const unavailable = () =>
  Object.assign(new Error('Impresora, rollo o pedido no disponible'), { code: 'UNAVAILABLE' });

printsRouter.post('/', async (req, res) => {
  const { printer_id, filament_ids, order_id = null, description } = req.body ?? {};
  if (!isId(printer_id) || (order_id !== null && !isId(order_id)) ||
      !Array.isArray(filament_ids) || filament_ids.length < 1 || filament_ids.length > 16 ||
      !filament_ids.every(isId) || new Set(filament_ids).size !== filament_ids.length ||
      typeof description !== 'string' || !description.trim() || description.length > 200) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  await transaction(async (db) => {
    const job = await db.query(
      `INSERT INTO print_jobs (printer_id, order_id, description, started_by)
       SELECT p.id, $2::int, $3::text, $4::int FROM printers p
       WHERE p.id = $1 AND p.status = 'disponible'
         AND ($2::int IS NULL OR EXISTS (SELECT 1 FROM orders
               WHERE id = $2::int AND status IN ('confirmado', 'en_produccion')))
       RETURNING id`,
      [printer_id, order_id, description.trim(), res.locals.user.id],
    );
    if (!job.rows[0]) throw unavailable();

    const rolls = await db.query(
      `INSERT INTO print_job_filaments (job_id, filament_id)
       SELECT $1::int, id FROM filaments
       WHERE id = ANY($2::int[]) AND NOT archived AND remaining_weight > 0`,
      [job.rows[0].id, filament_ids],
    );
    if (rolls.rowCount !== filament_ids.length) throw unavailable();
  });
  res.status(204).end();
});

printsRouter.post('/:id/finish', async (req, res) => {
  const { id } = req.params;
  const { filaments, hours, result, notes = '' } = req.body ?? {};
  if (typeof hours !== 'number' || hours < 0 || hours > 1000) {
    return res.status(400).json({ error: 'Horas inválidas' });
  }
  if (!/^\d{1,9}$/.test(id) || !['correcta', 'rechazada', 'fallida'].includes(result) ||
      typeof notes !== 'string' || notes.length > 1000 || !Array.isArray(filaments) ||
      !filaments.every((f) => isId(f?.filament_id) && isGrams(f.grams_used))) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const error = await transaction(async (db) => {
    const job = await db.query(
      'SELECT 1 FROM print_jobs WHERE id = $1 AND finished_at IS NULL FOR UPDATE',
      [id],
    );
    if (!job.rows[0]) return 'La impresión no existe o ya finalizó';

    const { rows: rolls } = await db.query(
      'SELECT filament_id FROM print_job_filaments WHERE job_id = $1 ORDER BY filament_id',
      [id],
    );
    const grams = new Map<number, number>(filaments.map((f) => [f.filament_id, f.grams_used]));
    if (grams.size !== rolls.length || !rolls.every((r) => grams.has(r.filament_id))) {
      return 'Faltan los gramos de algún rollo';
    }

    for (const { filament_id } of rolls) {
      const used = grams.get(filament_id)!;
      const { rows } = await db.query(
        'SELECT remaining_weight FROM filaments WHERE id = $1 FOR UPDATE',
        [filament_id],
      );
      const previous = rows[0].remaining_weight;
      const remaining = Math.max(0, previous - used);

      await db.query(
        `UPDATE print_job_filaments SET grams_used = $1, active = false
         WHERE job_id = $2 AND filament_id = $3`,
        [used, id, filament_id],
      );
      await db.query('UPDATE filaments SET remaining_weight = $1 WHERE id = $2',
        [remaining, filament_id]);
      await db.query(
        `INSERT INTO filament_movements (filament_id, previous_weight, new_weight, reason, user_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [filament_id, previous, remaining, `Impresión #${id}`, res.locals.user.id],
      );
    }

    await db.query(
      `UPDATE print_jobs SET finished_at = now(), finished_by = $1,
         result = $2, notes = $3, hours = $4 WHERE id = $5`,
      [res.locals.user.id, result, notes.trim(), hours, id],
    );
  });

  if (error) return res.status(409).json({ error });
  res.status(204).end();
});

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error.code === '23505') {
    res.status(409).json({ error: 'La impresora o un rollo ya están en uso' });
  } else if (error.code === 'UNAVAILABLE') {
    res.status(409).json({ error: error.message });
  } else {
    next(error);
  }
};
printsRouter.use(handleError);