import { createHash, randomBytes } from 'node:crypto';
import { Router, type CookieOptions, type RequestHandler } from 'express';
import { pool } from './db.js';
import { hashPassword, verifyPassword } from './password.js';

const COOKIE = 'axis_session';
const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
};

// Para que un usuario inexistente tarde lo mismo que uno real
const DUMMY_HASH = await hashPassword('dummy');

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = req.cookies[COOKIE];

  if (token) {
    // Valida la sesión y renueva la actividad en una sola consulta
    const { rows } = await pool.query(
      `UPDATE sessions s SET last_seen_at = now()
       FROM users u
       WHERE s.token_hash = $1 AND u.id = s.user_id AND u.active
         AND s.created_at > now() - interval '12 hours'
         AND s.last_seen_at > now() - CASE WHEN u.role = 'admin'
               THEN interval '15 minutes' ELSE interval '30 minutes' END
       RETURNING u.id, u.username, u.role`,
      [hashToken(token)],
    );

    if (rows[0]) {
      res.locals.user = rows[0];
      return next();
    }
  }

  res.status(401).json({ error: 'No autenticado' });
};

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const { rows } = await pool.query(
    'SELECT id, username, role, password_hash FROM users WHERE username = $1 AND active',
    [username.trim().toLowerCase()],
  );
  const user = rows[0];
  const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);

  if (!user || !valid) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  }

  const token = randomBytes(32).toString('hex');
  await pool.query('INSERT INTO sessions (token_hash, user_id) VALUES ($1, $2)', [
    hashToken(token),
    user.id,
  ]);

  res.cookie(COOKIE, token, { ...COOKIE_OPTIONS, maxAge: 12 * 60 * 60 * 1000 });
  res.json({ id: user.id, username: user.username, role: user.role });
});

authRouter.get('/me', requireAuth, (_req, res) => {
  res.json(res.locals.user);
});

authRouter.post('/logout', async (req, res) => {
  const token = req.cookies[COOKIE];
  if (token) {
    await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }
  res.clearCookie(COOKIE, COOKIE_OPTIONS);
  res.status(204).end();
});