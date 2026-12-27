import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';

const isNumber = (v: unknown, max: number) => typeof v === 'number' && v >= 0 && v <= max;

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

settingsRouter.get('/', requireRole('admin', 'ventas'), async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT kwh_price::float8 AS kwh_price, error_percent::float8 AS error_percent,
       supplies_percent::float8 AS supplies_percent,
       hourly_rate::float8 AS hourly_rate FROM settings`,
  );
  res.json(rows[0]);
});

settingsRouter.put('/', requireRole('admin'), async (req, res) => {
  const { kwh_price, error_percent, supplies_percent, hourly_rate = null } = req.body ?? {};
  if (hourly_rate !== null && !isNumber(hourly_rate, 999999999)) {
    return res.status(400).json({ error: 'Tarifa inválida' });
  }
  if ((kwh_price !== null && !isNumber(kwh_price, 999999)) ||
      (error_percent !== null && !isNumber(error_percent, 100)) ||
      !isNumber(supplies_percent, 500)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  await pool.query(
    'UPDATE settings SET kwh_price = $1, error_percent = $2, supplies_percent = $3, hourly_rate = $4',
    [kwh_price, error_percent, supplies_percent, hourly_rate],
  );
  res.status(204).end();
});