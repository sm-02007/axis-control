import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { calculateCost, type CostInput, type CostResult } from './costing.js';
import { pool } from './db.js';

const isId = (v: any) => Number.isInteger(v) && v > 0 && v <= 999999999;
const isNumber = (v: any, max = 999999999) => typeof v === 'number' && v >= 0 && v <= max;

const SETTINGS = `SELECT kwh_price::float8 AS kwh_price, error_percent::float8 AS error_percent,
  supplies_percent::float8 AS supplies_percent, hourly_rate::float8 AS hourly_rate FROM settings`;

type Calculation =
  | { error: string }
  | { input: CostInput; result: CostResult; missing: string[] };

// error: datos mal formados. missing: faltan datos y se calculan como 0
async function calculate(body: any): Promise<Calculation> {
  const {
    printer_id = 0, hours = 0, minutes = 0, multiplier = 0, filaments, supplies = [],
    work_hours = 0, work_minutes = 0, packaging = 0, shipping = 0,
    license_monthly = 0, license_units = 1, my_price = null,
  } = body ?? {};

  if (!isNumber(hours, 1000) || !isNumber(minutes, 59) ||
      !isNumber(work_hours, 1000) || !isNumber(work_minutes, 59)) return { error: 'Tiempo inválido' };
  if (!isNumber(multiplier, 100)) return { error: 'Multiplicador inválido' };
  if (![packaging, shipping, license_monthly].every((v) => isNumber(v))) {
    return { error: 'Costos inválidos' };
  }
  if (!isNumber(license_units, 999999)) return { error: 'Unidades inválidas' };
  if (my_price !== null && !isNumber(my_price)) return { error: 'Precio inválido' };
  if (!Array.isArray(filaments) || filaments.length < 1 || filaments.length > 16 ||
      !filaments.every((f) => isNumber(f?.filament_id) && isNumber(f.grams, 100000) &&
        (f.price_per_kg == null || isNumber(f.price_per_kg)))) {
    return { error: 'Revisá los filamentos' };
  }
  if (!Array.isArray(supplies) || supplies.length > 50 ||
      !supplies.every((s) => typeof s?.name === 'string' && s.name.length <= 100 &&
        isNumber(s.pack_price) && isNumber(s.pack_units) && isNumber(s.quantity, 100000))) {
    return { error: 'Revisá los insumos' };
  }

  const missing = new Set<string>();

  let printer_name = '';
  let watts = 0;
  let wear_per_hour = 0;
  const printer = isId(printer_id)
    ? (await pool.query(
        `SELECT name, watts::float8 AS watts, lifetime_hours,
           purchase_price::float8 AS purchase_price,
           COALESCE((SELECT SUM(price / life_hours) FROM printer_parts
             WHERE printer_id = printers.id), 0)::float8 AS parts_per_hour
         FROM printers WHERE id = $1`,
        [printer_id],
      )).rows[0]
    : undefined;

  if (!printer) {
    missing.add('Elegí una impresora');
  } else {
    printer_name = printer.name;
    if (printer.watts === null) missing.add('A la impresora le falta el consumo');
    else watts = printer.watts;

    if (printer.purchase_price === null || printer.lifetime_hours === null) {
      missing.add('A la impresora le falta el costo o la vida útil');
    } else {
      wear_per_hour = printer.purchase_price / printer.lifetime_hours + printer.parts_per_hour;
    }
  }

  const print_hours = hours + minutes / 60;
  if (print_hours === 0) missing.add('Falta el tiempo de impresión');

  const rolls = [];
  for (const f of filaments) {
    const roll = isId(f.filament_id)
      ? (await pool.query(
          `SELECT f.material, f.color_id, c.name AS color,
             f.material || ' ' || c.name || ' (' || b.name || ')' AS label,
             (f.price / f.initial_weight * 1000)::float8 AS price_per_kg
           FROM filaments f
           JOIN colors c ON c.id = f.color_id
           JOIN brands b ON b.id = f.brand_id WHERE f.id = $1`,
          [f.filament_id],
        )).rows[0]
      : undefined;
    if (!roll) missing.add('Elegí el rollo');
    if (!f.grams) missing.add('Faltan los gramos');
    rolls.push({
      filament_id: f.filament_id,
      label: roll?.label ?? '',
      material: roll?.material ?? '',
      color_id: roll?.color_id ?? 0,
      color: roll?.color ?? '',
      grams: f.grams,
      price_per_kg: f.price_per_kg ?? roll?.price_per_kg ?? 0,
    });
  }

  // Las tarifas salen siempre de Configuración
  const settings = (await pool.query(SETTINGS)).rows[0];
  if (settings.kwh_price === null) missing.add('Falta el precio del kWh (Configuración)');
  if (settings.error_percent === null) missing.add('Falta el margen de error (Configuración)');

  const work = work_hours + work_minutes / 60;
  if (work > 0 && settings.hourly_rate === null) {
    missing.add('Falta el precio de tu hora (Configuración)');
  }

  const validSupplies = supplies.filter((s) => s.pack_units > 0);
  if (validSupplies.length < supplies.length) missing.add('Faltan las unidades de un insumo');
  if (multiplier === 0) missing.add('Falta el multiplicador');
  if (license_monthly > 0 && license_units === 0) missing.add('Faltan las unidades por mes');

  const input = {
    printer_id, printer_name, watts, wear_per_hour,
    hours, minutes, print_hours,
    work_hours: work,
    hourly_rate: settings.hourly_rate ?? 0,
    kwh_price: settings.kwh_price ?? 0,
    error_percent: settings.error_percent ?? 0,
    supplies_percent: settings.supplies_percent,
    multiplier, filaments: rolls, supplies: validSupplies, packaging, shipping,
    license_monthly: license_units ? license_monthly : 0,
    license_units: license_units || 1,
    my_price,
  };
  return { input, result: calculateCost(input), missing: [...missing] };
}

export const calculationsRouter = Router();
calculationsRouter.use(requireAuth, requireRole('admin', 'ventas'));

calculationsRouter.get('/options', async (_req, res) => {
  const printers = await pool.query(
    `SELECT id, name FROM printers WHERE status <> 'fuera_de_servicio' ORDER BY name`,
  );
  const filaments = await pool.query(
    `SELECT f.id, b.name AS brand, f.material, c.name AS color,
       (f.price / f.initial_weight * 1000)::float8 AS price_per_kg
     FROM filaments f
     JOIN colors c ON c.id = f.color_id
     JOIN brands b ON b.id = f.brand_id
     WHERE NOT f.archived ORDER BY f.material, c.name`,
  );
  const settings = await pool.query(SETTINGS);
  res.json({ printers: printers.rows, filaments: filaments.rows, settings: settings.rows[0] });
});

// Calcula sin guardar
calculationsRouter.post('/preview', async (req, res) => {
  const calc = await calculate(req.body);
  if ('error' in calc) return res.status(400).json(calc);
  res.json({ result: calc.result, missing: calc.missing });
});

calculationsRouter.post('/', async (req, res) => {
  const name = req.body?.name;
  if (typeof name !== 'string' || !name.trim() || name.length > 100) {
    return res.status(400).json({ error: 'Poné un nombre' });
  }
  const calc = await calculate(req.body);
  if ('error' in calc) return res.status(400).json(calc);
  if (calc.missing.length) return res.status(400).json({ error: calc.missing[0] });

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