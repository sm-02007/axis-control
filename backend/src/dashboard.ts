import { Router } from 'express';
import { requireAuth } from './auth.js';
import { pool } from './db.js';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get('/', async (_req, res) => {
  const { role } = res.locals.user;
  const data: Record<string, unknown[]> = {};

  if (role !== 'produccion') {
    const { rows } = await pool.query(
      `SELECT o.id, c.name AS client_name, o.status,
         to_char(o.due_date, 'YYYY-MM-DD') AS due_date,
         COALESCE(o.due_date < (now() AT TIME ZONE 'America/Argentina/Cordoba')::date, false) AS late,
         (SELECT COALESCE(SUM(quantity * unit_price), 0) FROM order_items
            WHERE order_id = o.id)::float8 AS total
       FROM orders o JOIN clients c ON c.id = o.client_id
       WHERE o.status IN ('presupuestado', 'confirmado', 'en_produccion', 'listo')
       ORDER BY o.due_date NULLS LAST, o.id`,
    );
    data.orders = rows;
  }

  if (role !== 'ventas') {
    const prints = await pool.query(
      `SELECT j.id, j.description, j.started_at, p.name AS printer
       FROM print_jobs j JOIN printers p ON p.id = j.printer_id
       WHERE j.finished_at IS NULL ORDER BY j.started_at`,
    );
    const stock = await pool.query(
      `SELECT f.material, c.name AS color, c.hex,
         SUM(CASE WHEN f.archived THEN 0 ELSE f.remaining_weight END)::int AS grams
       FROM filaments f JOIN colors c ON c.id = f.color_id
       GROUP BY f.material, c.id
       HAVING SUM(CASE WHEN f.archived THEN 0 ELSE f.remaining_weight END) < 200
       ORDER BY grams`,
    );
    data.prints = prints.rows;
    data.stock = stock.rows;
  }

  res.json(data);
});