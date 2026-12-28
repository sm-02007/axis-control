import express from 'express';
import cookieParser from 'cookie-parser';
import { authRouter } from './auth.js';
import { clientsRouter } from './clients.js';
import { productsRouter } from './products.js';
import { ordersRouter } from './orders.js';
import { printersRouter } from './printers.js';
import { filamentsRouter } from './filaments.js';
import { printsRouter } from './prints.js';
import { settingsRouter } from './settings.js';
import { calculationsRouter } from './calculations.js';
import { colorsRouter } from './colors.js';
import { dashboardRouter } from './dashboard.js';
import { brandsRouter } from './brands.js';
import { pool } from './db.js';

const app = express();
const PORT = 3000;

// Protección CSRF: los cambios exigen un header propio
app.use((req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !req.get('X-AXIS-Request')) {
    return res.status(403).json({ error: 'Pedido no permitido' });
  }
  next();
});

app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRouter);
app.use('/api/clients', clientsRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/printers', printersRouter);
app.use('/api/filaments', filamentsRouter);
app.use('/api/prints', printsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/calculations', calculationsRouter);
app.use('/api/colors', colorsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/brands', brandsRouter);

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