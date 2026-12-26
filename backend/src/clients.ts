import { Router } from 'express';
import { requireAuth, requireRole } from './auth.js';
import { pool } from './db.js';

const TYPES = ['whatsapp', 'instagram', 'email', 'otro'];
const FIELDS = 'id, name, contact_type, contact, notes, archived';

// Devuelve los datos limpios, o null si no son válidos
function parseClient(body: any) {
  const { name, contact_type, contact, notes = '' } = body ?? {};
  if ([name, contact, notes].some((v) => typeof v !== 'string')) return null;
  if (!name.trim() || !contact.trim() || !TYPES.includes(contact_type)) return null;
  if (name.length > 100 || contact.length > 100 || notes.length > 1000) return null;
  return [name.trim(), contact_type, contact.trim(), notes.trim()];
}

export const clientsRouter = Router();
clientsRouter.use(requireAuth, requireRole('admin', 'ventas'));

clientsRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${FIELDS} FROM clients
     WHERE archived = $1 AND strpos(lower(name || ' ' || contact), lower($2)) > 0
     ORDER BY name`,
    [req.query.archived === 'true', String(req.query.search ?? '')],
  );
  res.json(rows);
});

clientsRouter.post('/', async (req, res) => {
  const values = parseClient(req.body);
  if (!values) return res.status(400).json({ error: 'Datos inválidos' });

  const { rows } = await pool.query(
    `INSERT INTO clients (name, contact_type, contact, notes)
     VALUES ($1, $2, $3, $4) RETURNING ${FIELDS}`,
    values,
  );
  res.status(201).json(rows[0]);
});

clientsRouter.put('/:id', async (req, res) => {
  const values = parseClient(req.body);
  const { archived } = req.body ?? {};
  if (!values || typeof archived !== 'boolean' || !/^\d{1,9}$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const { rows } = await pool.query(
    `UPDATE clients SET name = $1, contact_type = $2, contact = $3, notes = $4, archived = $5
     WHERE id = $6 RETURNING ${FIELDS}`,
    [...values, archived, req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ error: 'Cliente no encontrado' });
  res.json(rows[0]);
});