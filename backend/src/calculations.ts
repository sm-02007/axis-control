import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { calculateCost, type CostInput, type CostResult } from './costing.js';
import { pool } from './db.js';

const isId = (v: any) => Number.isInteger(v) && v > 0 && v <= 999999999;
const isNumber = (v: any, max = 999999999) => typeof v === 'number' && v >= 0 && v <= max;

const SETTINGS = `SELECT kwh_price::float8 AS kwh_price, error_percent::float8 AS error_percent,
  supplies_percent::float8 AS supplies_percent, hourly_rate::float8 AS hourly_rate FROM settings`;

type Calculation = { error: string } | { input: CostInput; result: CostResult };

// Valida, completa con los datos guardados y calcula
async function calculate(body: any): Promise<Calculation> {
  const {
    printer_id, hours = 0, minutes = 0, multiplier, filaments, supplies = [],
    work_hours = 0, work_minutes = 0, packaging = 0, shipping = 0,
    license_monthly = 0, license_units = 1, my_price = null,
  } = body ?? {};

  if (!isId(printer_id)) return { error: 'Elegí una impresora' };
  if (!isNumber(hours, 1000) || !isNumber(minutes, 59) ||
      !isNumber(work_hours, 1000) || !isNumber(work_minutes, 59)) return { error: 'Tiempo inválido' };
  if (!isNumber(multiplier, 100) || multiplier === 0) return { error: 'Multiplicador inválido' };
  if (![packaging, shipping, license_monthly].every((v) => isNumber(v))) {
    return { error: 'Costos inválidos' };
  }
  if (!isNumber(license_units, 999999) || license_units === 0) return { error: 'Unidades inválidas' };
  if (my_price !== null && !isNumber(my_price)) return { error: 'Precio inválido' };

  if (!Array.isArray(filaments) || filaments.length < 1 || filaments.length > 16 ||
      !filaments.every((f) => isId(f?.filament_id) && isNumber(f.grams, 100000) &&
        (f.price_per_kg == null || isNumber(f.price_per_kg)))) {
    return { error: 'Revisá los filamentos' };
  }
  if (!Array.isArray(supplies) || supplies.length > 50 ||
      !supplies.every((s) => typeof s?.name === 'string' && s.name.length <= 100 &&
        isNumber(s.pack_price) && isNumber(s.pack_units) && s.pack_units > 0 &&
        isNumber(s.quantity, 100000))) {
    return { error: 'Revisá los insumos' };
  }

  const settings = (await pool.query(SETTINGS)).rows[0];
  const kwh_price = body.kwh_price ?? settings.kwh_price;
  const error_percent = body.error_percent ?? settings.error_percent;
  const supplies_percent = body.supplies_percent ?? settings.supplies_percent;
  const work = work_hours + work_minutes / 60;
  const hourly_rate = body.hourly_rate ?? settings.hourly_rate ?? (work === 0 ? 0 : null);

  if (!isNumber(kwh_price)) return { error: 'Falta el precio del kWh' };
  if (!isNumber(error_percent, 100)) return { error: 'Falta el margen de error' };
  if (!isNumber(supplies_percent, 500)) return { error: 'Recargo de insumos inválido' };
  if (!isNumber(hourly_rate)) return { error: 'Falta la tarifa por hora' };

  const printer = (await pool.query(
    `SELECT name, watts::float8 AS watts, lifetime_hours,
       purchase_price::float8 AS purchase_price,
       COALESCE((SELECT SUM(price / life_hours) FROM printer_parts
         WHERE printer_id = printers.id), 0)::float8 AS parts_per_hour
     FROM printers WHERE id = $1`,
    [printer_id],
  )).rows[0];
  if (!printer) return { error: 'La impresora no existe' };
  if (printer.watts === null || printer.purchase_price === null || printer.lifetime_hours === null) {
    return { error: 'A la impresora le faltan consumo, costo o vida útil' };
  }

  const rolls = [];
  for (const f of filaments) {
    const roll = (await pool.query(
      `SELECT material || ' ' || color || ' (' || brand || ')' AS label,
         (price / initial_weight * 1000)::float8 AS price_per_kg
       FROM filaments WHERE id = $1`,
      [f.filament_id],
    )).rows[0];
    if (!roll) return { error: 'Un rollo no existe' };
    rolls.push({
      filament_id: f.filament_id,
      label: roll.label,
      grams: f.grams,
      price_per_kg: f.price_per_kg ?? roll.price_per_kg,
    });
  }

  const input = {
    printer_id, printer_name: printer.name, watts: printer.watts,
    wear_per_hour: printer.purchase_price / printer.lifetime_hours + printer.parts_per_hour,
    hours, minutes, print_hours: hours + minutes / 60,
    work_hours: work, hourly_rate, kwh_price, error_percent, supplies_percent,
    multiplier, filaments: rolls, supplies, packaging, shipping,
    license_monthly, license_units, my_price,
  };
  return { input, result: calculateCost(input) };
}

export const calculationsRouter = Router();
calculationsRouter.use(requireAuth, requireRole('admin', 'ventas'));

calculationsRouter.get('/options', async (_req, res) => {
  const printers = await pool.query(
    `SELECT id, name FROM printers WHERE status <> 'fuera_de_servicio' ORDER BY name`,
  );
  const filaments = await pool.query(
    `SELECT id, brand, material, color, (price / initial_weight * 1000)::float8 AS price_per_kg
     FROM filaments WHERE NOT archived ORDER BY material, color`,
  );
  const settings = await pool.query(SETTINGS);
  res.json({ printers: printers.rows, filaments: filaments.rows, settings: settings.rows[0] });
});

// Calcula sin guardar
calculationsRouter.post('/preview', async (req, res) => {
  const calc = await calculate(req.body);
  if ('error' in calc) return res.status(400).json(calc);
  res.json(calc.result);
});

calculationsRouter.post('/', async (req, res) => {
  const name = req.body?.name;
  if (typeof name !== 'string' || !name.trim() || name.length > 100) {
    return res.status(400).json({ error: 'Poné un nombre' });
  }
  const calc = await calculate(req.body);
  if ('error' in calc) return res.status(400).json(calc);

  const { rows } = await pool.query(
    `INSERT INTO calculations (name, input, result, created_by)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [name.trim(), JSON.stringify(calc.input), JSON.stringify(calc.result), res.locals.user.id],
  );
  res.status(201).json(rows[0]);
});

calculationsRouter.get('/', async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT id, name, input, result, created_at FROM calculations ORDER BY id DESC LIMIT 100',
  );
  res.json(rows);
});