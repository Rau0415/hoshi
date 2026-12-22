// Vincular, listar y revocar dispositivos
import { Router } from 'express';
import { crearCodigo, exigirDispositivo, listarDispositivos, registrar, revocar } from '../auth.js';
import { limitar } from '../limite.js';
import { epoca, revActual } from '../servicios/sync.js';

export const dispositivos = Router();

// Es lo único que se puede llamar sin token: pocos intentos, para que no se pueda adivinar el código
dispositivos.post('/register', limitar(10), (req, res) => {
  const { codigo, nombre } = req.body ?? {};
  if (typeof codigo !== 'string' || typeof nombre !== 'string' || !nombre.trim()) {
    return res.status(400).json({ error: 'peticion_invalida' });
  }
  const nuevo = registrar(codigo.slice(0, 40), nombre.trim().slice(0, 40));
  if (!nuevo) return res.status(403).json({ error: 'codigo_invalido' });
  res.json({ ...nuevo, epoca: epoca(), vacio: revActual() === 0 });
});

dispositivos.use(exigirDispositivo);

dispositivos.get('/', (req, res) => {
  res.json({ dispositivos: listarDispositivos().map((d) => ({ ...d, actual: d.id === req.dispositivo.id })) });
});

// Un dispositivo ya vinculado puede generar el código para vincular otro
dispositivos.post('/code', (req, res) => res.json(crearCodigo()));

dispositivos.post('/revoke', (req, res) => {
  if (typeof req.body?.id !== 'string') return res.status(400).json({ error: 'peticion_invalida' });
  res.json({ revocado: revocar(req.body.id) });
});
