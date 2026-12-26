import express from 'express';
import cookieParser from 'cookie-parser';
import { authRouter } from './auth.js';
import { pool } from './db.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRouter);

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'ok' });
  } catch (error) {
    console.error(error);
    res.status(503).json({ status: 'error', database: 'error' });
  }
});

app.listen(PORT, 'localhost', (error) => {
  if (error) throw error;
  console.log(`API en http://localhost:${PORT}`);
});