import { Pool } from 'pg';

// Lee las variables PG* del .env
export const pool = new Pool({ connectionTimeoutMillis: 5000 });

// Evita que se caiga el servidor si se corta una conexión inactiva
pool.on('error', (error) => console.error('Error de PostgreSQL:', error.message));