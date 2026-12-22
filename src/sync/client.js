// Llamadas a la API de Hoshi Server
import { PROTOCOLO } from './config.js';

/** Error de la API: `tipo` dice qué ha pasado (sin_conexion, no_autorizado, version, descarga_primero…). */
export class ErrorServidor extends Error {
  constructor(tipo) {
    super(tipo);
    this.tipo = tipo;
  }
}

const TIPOS = { 401: 'no_autorizado', 403: 'codigo_invalido', 409: 'descarga_primero', 413: 'demasiado_grande', 426: 'version', 429: 'demasiadas' };

/** Llama a la API. Con `cuerpo` es un POST; sin él, un GET. */
export async function llamar({ servidor, token }, ruta, cuerpo, espera = 60_000) {
  let r;
  try {
    r = await fetch(`${servidor}/api/v1${ruta}`, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      headers: {
        'X-Hoshi-Protocolo': String(PROTOCOLO),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(cuerpo !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(espera),
    });
  } catch {
    throw new ErrorServidor('sin_conexion'); // PC apagado, Tailscale desconectado…
  }
  if (r.status === 502 || r.status === 503 || r.status === 504) throw new ErrorServidor('sin_conexion');
  if (!r.ok) throw new ErrorServidor(TIPOS[r.status] ?? 'error');
  try {
    return await r.json();
  } catch {
    throw new ErrorServidor('sin_conexion'); // respuesta cortada a medias
  }
}

/** ¿Está el servidor encendido y habla la misma versión? Espera poco, para no molestar si no está. */
export async function comprobar(servidor) {
  const r = await llamar({ servidor }, '/health', undefined, 8000);
  if (r.service !== 'hoshi-server') throw new ErrorServidor('sin_conexion');
  if (r.protocolVersion !== PROTOCOLO) throw new ErrorServidor('version');
}

/** "mi-pc.red.ts.net" → "https://mi-pc.red.ts.net". Devuelve null si no es una dirección válida. */
export function normalizarServidor(texto) {
  const limpio = texto.trim();
  if (!limpio) return null;
  const local = /^(http:\/\/)?(localhost|127\.0\.0\.1)(:|\/|$)/i.test(limpio);
  try {
    const url = new URL(/^https?:\/\//i.test(limpio) ? limpio : `${local ? 'http' : 'https'}://${limpio}`);
    // Sin cifrar solo se admite este mismo ordenador
    if (url.protocol === 'http:' && !local) return null;
    return url.origin;
  } catch {
    return null;
  }
}
