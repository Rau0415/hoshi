// Quién puede hablar con el servidor: cada dispositivo tiene su propio token secreto,
// que recibe una sola vez al vincularse con un código de un solo uso.
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { bd, transaccion } from './database.js';

const huella = (texto) => createHash('sha256').update(texto).digest('hex');

// Sin letras ni números que se confundan (0/O, 1/I/L)
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MINUTOS_CODIGO = 30;

/** Crea un código de vinculación de 8 caracteres, p. ej. "K7QM-2XRA". */
export function crearCodigo() {
  const codigo = Array.from({ length: 8 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
  const ahora = Date.now();
  bd.prepare('DELETE FROM codigos WHERE caduca < ?').run(ahora);
  bd.prepare('INSERT INTO codigos (codigo_hash, caduca) VALUES (?, ?)').run(huella(codigo), ahora + MINUTOS_CODIGO * 60_000);
  return { codigo: `${codigo.slice(0, 4)}-${codigo.slice(4)}`, minutos: MINUTOS_CODIGO };
}

/** Canjea un código por un dispositivo nuevo. Devuelve null si el código no vale. */
export function registrar(codigo, nombre) {
  const limpio = String(codigo).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return transaccion(() => {
    const usado = bd.prepare('DELETE FROM codigos WHERE codigo_hash = ? AND caduca >= ?').run(huella(limpio), Date.now());
    if (!usado.changes) return null;
    const id = randomUUID();
    const token = randomBytes(32).toString('base64url');
    bd.prepare('INSERT INTO dispositivos (id, nombre, token_hash, creado, visto) VALUES (?, ?, ?, ?, ?)')
      .run(id, nombre, huella(token), Date.now(), Date.now());
    return { id, token };
  });
}

/** Middleware: deja pasar solo a dispositivos vinculados y no revocados. */
export function exigirDispositivo(req, res, next) {
  const token = /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1];
  const d = token && bd.prepare('SELECT id, nombre FROM dispositivos WHERE token_hash = ? AND revocado IS NULL').get(huella(token));
  if (!d) return res.status(401).json({ error: 'no_autorizado' });
  bd.prepare('UPDATE dispositivos SET visto = ? WHERE id = ?').run(Date.now(), d.id);
  req.dispositivo = d;
  next();
}

export const listarDispositivos = () =>
  bd.prepare('SELECT id, nombre, creado, visto FROM dispositivos WHERE revocado IS NULL ORDER BY creado').all();

export const revocar = (id) =>
  bd.prepare('UPDATE dispositivos SET revocado = ? WHERE id = ? AND revocado IS NULL').run(Date.now(), id).changes > 0;
