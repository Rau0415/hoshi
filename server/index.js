// Hoshi Server: punto de encuentro entre los dispositivos de Hoshi.
// Solo escucha en este PC (127.0.0.1); Tailscale Serve lo publica con HTTPS en la red privada.
import express from 'express';
import { exigirDispositivo, crearCodigo, listarDispositivos } from './auth.js';
import { MAX_PETICION, ORIGENES, PROTOCOLO, PUERTO } from './config.js';
import { migrar } from './database.js';
import { limitar } from './limite.js';
import { dispositivos } from './rutas/dispositivos.js';
import { sync } from './rutas/sync.js';
import { copiaDiaria, crearCopia } from './servicios/backup.js';

migrar(crearCopia);

const app = express();
app.disable('x-powered-by');

// CORS: el navegador solo deja que la web de Hoshi lea las respuestas.
// No sustituye a la autenticación: sin token no se accede a ningún dato.
app.use((req, res, next) => {
  const origen = req.get('origin');
  res.vary('Origin');
  if (origen && ORIGENES.includes(origen)) {
    res.set({
      'Access-Control-Allow-Origin': origen,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Hoshi-Protocolo',
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Max-Age': '600',
    });
    // Permiso para que una web pública (GitHub Pages) llame a una red privada
    if (req.get('access-control-request-private-network')) res.set('Access-Control-Allow-Private-Network', 'true');
  }
  res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const api = express.Router();
app.use('/api/v1', limitar(600), api);

api.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'hoshi-server', protocolVersion: PROTOCOLO });
});

// A partir de aquí, app y servidor tienen que hablar la misma versión del protocolo
api.use((req, res, next) => {
  if (Number(req.get('x-hoshi-protocolo')) !== PROTOCOLO) {
    return res.status(426).json({ error: 'version_incompatible', protocolVersion: PROTOCOLO });
  }
  next();
});
// Las peticiones sin token solo pueden ser pequeñas; las grandes, después de identificarse
api.use('/devices', express.json({ limit: '10kb' }), dispositivos);
api.use('/sync', exigirDispositivo, express.json({ limit: MAX_PETICION }), sync);

app.use((req, res) => res.status(404).json({ error: 'no_existe' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const estado = err.status ?? 500;
  // Se apunta el error, pero nunca los datos ni el token
  if (estado >= 500) console.error(new Date().toLocaleString('es-ES'), req.method, req.path, err.message);
  res.status(estado).json({ error: estado === 413 ? 'demasiado_grande' : 'error' });
});

const servidor = app.listen(PUERTO, '127.0.0.1', (error) => {
  if (error) {
    console.error(error.code === 'EADDRINUSE'
      ? `El puerto ${PUERTO} ya está en uso: puede que Hoshi Server ya esté abierto en otra ventana.`
      : error.message);
    process.exit(1);
  }
  const vinculados = listarDispositivos();
  console.log(`
====================================
            HOSHI SERVER
====================================

Servidor iniciado correctamente
Puerto local:   ${PUERTO}
Base de datos:  SQLite
Dispositivos:   ${vinculados.map((d) => d.nombre).join(', ') || 'ninguno todavía'}
`);
  if (!vinculados.length) {
    const { codigo, minutos } = crearCodigo();
    console.log(`Código para vincular el primer dispositivo: ${codigo}  (vale ${minutos} minutos)`);
  }
  console.log('Para vincular otro dispositivo: npm run server:codigo\n');
});

// Copia del día: al arrancar y, si el PC se queda encendido, se comprueba cada hora
function intentarCopia() {
  try {
    copiaDiaria();
  } catch (e) {
    console.error('No se pudo hacer la copia de seguridad:', e.message);
  }
}
intentarCopia();
setInterval(intentarCopia, 3_600_000);

for (const s of ['SIGINT', 'SIGTERM']) {
  process.on(s, () => {
    servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  });
}
