// Subir y bajar cambios
import { Router } from 'express';
import { MAX_LOTE, TABLAS } from '../config.js';
import { cambiosDesde, epoca, guardarLote, revActual } from '../servicios/sync.js';
import { crearCopia, ultimaCopia } from '../servicios/backup.js';

export const sync = Router();

const entero = (v) => (/^\d{1,15}$/.test(String(v)) ? Number(v) : null);

// Comprueba la forma de cada cambio antes de tocar la base de datos
function cambioValido(c) {
  return (
    c && typeof c === 'object' &&
    TABLAS.includes(c.tabla) &&
    typeof c.syncId === 'string' && c.syncId.length > 0 && c.syncId.length <= 300 &&
    typeof c.borrado === 'boolean' &&
    (c.hace === undefined || (Number.isSafeInteger(c.hace) && c.hace >= 0)) &&
    (c.borrado || (c.datos && typeof c.datos === 'object' && !Array.isArray(c.datos)))
  );
}

sync.get('/pull', (req, res) => {
  const desde = entero(req.query.since ?? 0);
  if (desde === null) return res.status(400).json({ error: 'peticion_invalida' });
  res.json(cambiosDesde(desde, MAX_LOTE));
});

sync.post('/push', (req, res) => {
  const { cambios, epoca: epocaCliente } = req.body ?? {};
  const desde = entero(req.body?.since);
  if (desde === null || !Array.isArray(cambios) || cambios.length > MAX_LOTE || !cambios.every(cambioValido)) {
    return res.status(400).json({ error: 'peticion_invalida' });
  }
  const rev = epocaCliente === epoca() ? guardarLote(req.dispositivo.id, desde, cambios) : null;
  // 409: hay cambios que este dispositivo aún no ha visto; tiene que descargarlos antes
  if (rev === null) return res.status(409).json({ error: 'descarga_primero' });
  res.json({ rev });
});

sync.get('/status', (req, res) => {
  res.json({ rev: revActual(), epoca: epoca(), ultimaCopia: ultimaCopia() });
});

sync.post('/backup', (req, res) => {
  crearCopia();
  res.json({ ultimaCopia: ultimaCopia() });
});
