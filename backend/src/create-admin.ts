import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { pool } from './db.js';
import { hashPassword } from './password.js';

// Permite ocultar lo que se escribe
let hidden = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!hidden) process.stdout.write(chunk);
    callback();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

async function askHidden(label: string) {
  process.stdout.write(label);
  hidden = true;
  const answer = await rl.question('');
  hidden = false;
  process.stdout.write('\n');
  return answer;
}

try {
  const username = (await rl.question('Usuario: ')).trim().toLowerCase();
  const password = await askHidden('Contraseña (mínimo 12): ');
  const repeated = await askHidden('Repetir contraseña: ');

  if (!username) throw new Error('El usuario es obligatorio');
  if (password.length < 12) throw new Error('La contraseña es muy corta');
  if (password !== repeated) throw new Error('Las contraseñas no coinciden');

  await pool.query(
    'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)',
    [username, await hashPassword(password), 'admin'],
  );
  console.log(`Administrador "${username}" creado`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}