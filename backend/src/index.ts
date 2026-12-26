import express from 'express';

const app = express();
const PORT = 3000;

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, 'localhost', (error) => {
  if (error) throw error;
  console.log(`API en http://localhost:${PORT}`);
});
