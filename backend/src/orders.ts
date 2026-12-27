import { Router, type ErrorRequestHandler } from 'express';
import type { PoolClient } from 'pg';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';

// Desde cada estado, a cuáles se puede pasar
const TRANSITIONS: Record<string, string[]> = {
  presupuestado: ['confirmado', 'cancelado'],
  confirmado: ['en_produccion', 'presupuestado', 'cancelado'],
  en_produccion: ['listo', 'confirmado', 'cancelado'],
  listo: ['entregado', 'en_produccion', 'cancelado'],
  entregado: [],
  cancelado: [],
};

const isId = (v: any) => Number.isInteger(v) && v > 0 && v <= 999999999;
const isIdParam = (v: string) => /^\d{1,9}$/.test(v);

export function isDate(v: unknown) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(v);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(v);
}

function parseDetails(body: any) {
  const { due_date = null, notes = '' } = body ?? {};
  if (due_date !== null && !isDate(due_date)) return null;
  if (typeof notes !== 'string' || notes.length > 1000) return null;
  return [due_date, notes.trim()];
}

function parseItems(items: any) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) return null;

  const valid = items.every((i) =>
    (i?.product_id == null || isId(i.product_id)) &&
    typeof i?.description === 'string' && i.description.trim() && i.description.length <= 500 &&
        typeof (i.color ?? '') === 'string' && String(i.color ?? '').length <= 500 &&
    Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 9999 &&
    typeof i.unit_price === 'number' && i.unit_price >= 0 && i.unit_price <= 999999999,
  );
  return valid ? items : null;
}

// Todo se guarda junto o no se guarda nada
export async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await work(db);
    await db.query('COMMIT');
    return result;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

async function insertItems(db: PoolClient, orderId: number | string, items: any[]) {
  for (const i of items) {
    const color = (i.color ?? '').trim();

    // Los productos "a elección" necesitan un color
    if (!color && i.product_id) {
      const { rows } = await db.query(
        "SELECT 1 FROM products WHERE id = $1 AND color_mode = 'eleccion'",
        [i.product_id],
      );
      if (rows.length) throw Object.assign(new Error('Falta elegir el color'), { code: 'COLOR' });
    }

    await db.query(
      `INSERT INTO order_items (order_id, product_id, description, quantity, unit_price, color)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [orderId, i.product_id ?? null, i.description.trim(), i.quantity, i.unit_price, color],
    );
  }
}

async function addHistory(db: PoolClient, orderId: number | string, status: string, userId: number) {
  await db.query(
    'INSERT INTO order_history (order_id, status, user_id) VALUES ($1, $2, $3)',
    [orderId, status, userId],
  );
}

// Bloquea el pedido para que no lo cambien dos operaciones a la vez
async function lockStatus(db: PoolClient, id: string): Promise<string | undefined> {
  const { rows } = await db.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [id]);
  return rows[0]?.status;
}

export const ordersRouter = Router();
ordersRouter.use(requireAuth, requireRole('admin', 'ventas'));

ordersRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.status, to_char(o.due_date, 'YYYY-MM-DD') AS due_date,
       c.name AS client_name,
       COALESCE(SUM(i.quantity * i.unit_price), 0)::float8 AS total
     FROM orders o
     JOIN clients c ON c.id = o.client_id
     LEFT JOIN order_items i ON i.order_id = o.id
     WHERE $1 = '' OR o.status = $1
     GROUP BY o.id, c.name
     ORDER BY o.due_date NULLS LAST, o.id`,
    [String(req.query.status ?? '')],
  );
  res.json(rows);
});

ordersRouter.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!isIdParam(id)) return res.status(400).json({ error: 'Datos inválidos' });

  const order = await pool.query(
    `SELECT o.id, o.client_id, c.name AS client_name, o.status,
       to_char(o.due_date, 'YYYY-MM-DD') AS due_date, o.notes
     FROM orders o JOIN clients c ON c.id = o.client_id WHERE o.id = $1`,
    [id]
  );
  if (!order.rows[0]) return res.status(404).json({ error: 'Pedido no encontrado' });

  const items = await pool.query(
    `SELECT product_id, description, quantity, unit_price::float8 AS unit_price, color
     FROM order_items WHERE order_id = $1 ORDER BY id`,
    [id],
  );
  const history = await pool.query(
    `SELECT h.status, h.created_at, u.username
     FROM order_history h JOIN users u ON u.id = h.user_id
     WHERE h.order_id = $1 ORDER BY h.id`,
    [id],
  );
  const next_statuses = TRANSITIONS[order.rows[0].status];
  res.json({ ...order.rows[0], next_statuses, items: items.rows, history: history.rows });
});

ordersRouter.post('/', async (req, res) => {
  const details = parseDetails(req.body);
  const items = parseItems(req.body?.items);
  if (!details || !items || !isId(req.body.client_id)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const id = await transaction(async (db) => {
    const { rows } = await db.query(
      'INSERT INTO orders (client_id, due_date, notes) VALUES ($1, $2, $3) RETURNING id',
      [req.body.client_id, ...details],
    );
    await insertItems(db, rows[0].id, items);
    await addHistory(db, rows[0].id, 'presupuestado', res.locals.user.id);
    return rows[0].id;
  });
  res.status(201).json({ id });
});

ordersRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const details = parseDetails(req.body);
  const changesItems = req.body?.items !== undefined || req.body?.client_id !== undefined;
  const items = changesItems ? parseItems(req.body.items) : null;

  if (!isIdParam(id) || !details || (changesItems && (!items || !isId(req.body.client_id)))) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const error = await transaction(async (db) => {
    const status = await lockStatus(db, id);
    if (!status) return 'Pedido no encontrado';
    if (items && status !== 'presupuestado') {
      return 'Solo se pueden editar ítems y cliente en presupuestado';
    }

    await db.query('UPDATE orders SET due_date = $1, notes = $2 WHERE id = $3', [...details, id]);
    if (items) {
      await db.query('UPDATE orders SET client_id = $1 WHERE id = $2', [req.body.client_id, id]);
      await db.query('DELETE FROM order_items WHERE order_id = $1', [id]);
      await insertItems(db, id, items);
    }
  });

  if (error) return res.status(409).json({ error });
  res.status(204).end();
});

ordersRouter.put('/:id/status', async (req, res) => {
  const { id } = req.params;
  const status = req.body?.status;
  if (!isIdParam(id) || typeof status !== 'string') {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const error = await transaction(async (db) => {
    const current = await lockStatus(db, id);
    if (!current) return 'Pedido no encontrado';
    if (!TRANSITIONS[current].includes(status)) return 'Cambio de estado no permitido';

    await db.query('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    await addHistory(db, id, status, res.locals.user.id);
  });

  if (error) return res.status(409).json({ error });
  res.status(204).end();
});

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (error.code === 'COLOR') {
    res.status(400).json({ error: error.message });
    return;
  }
  if (error.code !== '23503') return next(error);
  res.status(400).json({ error: 'El cliente o producto no existe' });
};
ordersRouter.use(handleError);