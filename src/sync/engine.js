// Motor de sincronización: cuándo y en qué orden se habla con Hoshi Server.
//
// Cada pasada: 1) ¿está el PC?  2) descargar y aplicar lo nuevo  3) subir lo pendiente.
// Si el PC está apagado no pasa nada: los cambios se quedan en la cola hasta la próxima.
import { liveQuery } from 'dexie';
import { db } from '../db/db.js';
import { TABLAS, ajusteLocal } from './config.js';
import { ErrorServidor, comprobar, llamar } from './client.js';
import { aplicarCambios, prepararEnvio } from './aplicar.js';
import { elegir, uuid } from './queue.js';
import { serializarFila } from './serialization.js';

const CADA = 60_000; // con Hoshi abierta y el PC encendido
const MAX_ESPERA = 10 * 60_000; // con el PC apagado se va espaciando hasta aquí
const TRAS_CAMBIO = 2000; // pausa tras un cambio, para juntar varios
const MAX_BYTES_LOTE = 4_000_000;
const MAX_REGISTROS_LOTE = 300;

// ---------- Estado visible (lo lee la interfaz con useSync) ----------

// fase: 'reposo' | 'sincronizando' | 'conectado' | 'desconectado' | 'no_autorizado' | 'version' | 'error'
let estado = { fase: 'reposo' };
const oyentes = new Set();
export const leerEstado = () => estado;
export function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
function cambiarFase(fase) {
  if (estado.fase === fase) return;
  estado = { fase };
  oyentes.forEach((fn) => fn());
}

// ---------- Aviso de "sincronizado" ----------

// Solo avisan las sincronizaciones que importan: al abrir la app, al volver a ella, al pulsar
// "Sincronizar ahora" o cuando llega algo de otro dispositivo. Las automáticas, en silencio.
const PAUSA_AVISO = 10 * 60_000; // al volver a la app sin novedades, como mucho uno cada 10 minutos
let avisar = null; // 'siempre' | 'pausado': lo pedido y aún no avisado (con el PC apagado, espera)
let ultimoAviso = 0;
const oyentesAviso = new Set();
/** Llama a fn({ recibidos, enviados }) cuando una sincronización termina bien y toca avisar. */
export function alSincronizar(fn) {
  oyentesAviso.add(fn);
  return () => oyentesAviso.delete(fn);
}
function anunciar({ recibidos, enviados }) {
  const toca = recibidos > 0 || avisar === 'siempre'
    || (avisar === 'pausado' && (enviados > 0 || Date.now() - ultimoAviso > PAUSA_AVISO));
  avisar = null;
  if (!toca) return;
  ultimoAviso = Date.now();
  oyentesAviso.forEach((fn) => fn({ recibidos, enviados }));
}

// ---------- Datos de este dispositivo ----------

const leerMeta = async (key) => (await db.syncMeta.get(key))?.value;
const guardarMeta = (key, value) => db.syncMeta.put({ key, value });
/** { servidor, token, id, nombre } o undefined si no está vinculado. */
export const leerVinculo = () => leerMeta('vinculo');

// ---------- Una pasada completa ----------

/** Deja en la cola todos los registros. `inicial`: al chocar, manda lo que haya en el servidor. */
async function encolarTodo(inicial) {
  await db.transaction('rw', [...TABLAS.map((t) => db[t]), db.syncQueue], async () => {
    await db.syncQueue.clear();
    for (const [i, tabla] of TABLAS.entries()) {
      const ids = tabla === 'settings'
        ? (await db.settings.toCollection().primaryKeys()).filter((k) => !ajusteLocal(k))
        : await db[tabla].orderBy('syncId').keys();
      await db.syncQueue.bulkPut(ids.map((syncId) => ({
        tabla, syncId, borrado: false, campos: null, sello: uuid(),
        creado: Date.now() + i, // se suben por tablas: las misiones, antes que sus días cumplidos
        ...(inicial && { inicial: true }),
      })));
    }
  });
}

/** Descarga todo lo posterior al cursor y lo aplica de una vez. */
async function descargar(vinculo, modo = 'normal') {
  let cursor = modo === 'reemplazar' ? 0 : ((await leerMeta('cursor')) ?? 0);
  const epoca = await leerMeta('epoca');
  const registros = [];
  let pagina;
  do {
    pagina = await llamar(vinculo, `/sync/pull?since=${cursor}`);
    if (epoca && pagina.epoca !== epoca && modo === 'normal') {
      // Se ha restaurado una copia en el PC: se empieza de cero y se vuelve a subir lo de aquí
      await encolarTodo(false);
      await db.syncMeta.bulkPut([{ key: 'cursor', value: 0 }, { key: 'epoca', value: pagina.epoca }]);
      return descargar(vinculo);
    }
    registros.push(...pagina.registros);
    cursor = pagina.hasta;
  } while (pagina.mas);
  if (registros.length || modo === 'reemplazar' || !epoca) {
    await aplicarCambios(registros, { hasta: cursor, epoca: pagina.epoca, dispositivoId: vinculo.id, desfase: (pagina.ahora ?? Date.now()) - Date.now(), modo });
  }
  return registros.length;
}

/** Sube un lote de la cola. Devuelve cuántos cambios ha subido (0: ya no queda nada). */
async function subirLote(vinculo) {
  // Se lee todo en la misma transacción, para subir una foto coherente
  const tablas = [...TABLAS.map((t) => db[t]), db.syncQueue, db.syncMeta];
  const { filas, since, epoca } = await db.transaction('r', tablas, async () => {
    const pendientes = await db.syncQueue.orderBy('creado').limit(MAX_REGISTROS_LOTE).toArray();
    const listas = [];
    for (const p of pendientes) {
      const fila = p.borrado
        ? null
        : p.tabla === 'settings' ? await db.settings.get(p.syncId) : await db[p.tabla].get({ syncId: p.syncId });
      listas.push({ p, fila, datos: fila ? await prepararEnvio(p.tabla, fila) : null });
    }
    return { filas: listas, since: await leerMeta('cursor'), epoca: await leerMeta('epoca') };
  });
  if (!filas.length) return 0;

  const cambios = [];
  const enviados = [];
  let bytes = 0;
  for (const { p, fila, datos } of filas) {
    const listo = datos && (await serializarFila(datos));
    bytes += listo ? JSON.stringify(listo).length : 0;
    if (cambios.length && bytes > MAX_BYTES_LOTE) break;
    // `hace`: cuánto hace que se tocó. Así el servidor lo apunta con su propio reloj
    const hace = Math.max(0, Date.now() - (p.editado ?? p.creado));
    cambios.push({ tabla: p.tabla, syncId: p.syncId, borrado: !listo, datos: listo, hace });
    enviados.push({ p, fila });
  }

  const { rev } = await llamar(vinculo, '/sync/push', { since, epoca, cambios });
  await db.transaction('rw', db.syncQueue, db.syncMeta, async () => {
    for (const { p, fila } of enviados) {
      const ahora = await db.syncQueue.get([p.tabla, p.syncId]);
      // Si se ha vuelto a tocar mientras se subía, sigue pendiente
      if (ahora?.sello === p.sello) await db.syncQueue.delete([p.tabla, p.syncId]);
      // (y ahora parte de lo que se acaba de subir)
      else if (ahora?.antes && fila) await db.syncQueue.put({ ...ahora, antes: elegir(fila, ahora.campos) });
    }
    await guardarMeta('cursor', rev);
  });
  return enviados.length;
}

async function pasada(modo) {
  const vinculo = await leerVinculo();
  if (!vinculo || (vinculo.sinDecidir && !modo)) return;
  await comprobar(vinculo.servidor);
  cambiarFase('sincronizando');
  let recibidos = await descargar(vinculo, modo);
  let enviados = 0;
  // Si otro dispositivo sube algo entre medias, el servidor pide descargar otra vez (409)
  for (let intentos = 0; ; ) {
    try {
      const subidos = await subirLote(vinculo);
      if (!subidos) break;
      enviados += subidos;
    } catch (e) {
      if (e.tipo !== 'descarga_primero' || ++intentos > 5) throw e;
      recibidos += await descargar(vinculo);
    }
  }
  const { ultimaCopia } = await llamar(vinculo, '/sync/status');
  await db.syncMeta.bulkPut([{ key: 'ultimaSync', value: Date.now() }, { key: 'ultimaCopia', value: ultimaCopia }]);
  cambiarFase('conectado');
  anunciar({ recibidos, enviados });
}

// ---------- Lanzar pasadas ----------

let enCurso = null;
let repetir = false;
let espera = CADA;
let reloj = null;

/** Sincroniza ahora. Nunca hay dos a la vez, ni siquiera con Hoshi abierta en varias pestañas. */
export function sincronizar(modo) {
  if (enCurso) {
    if (modo) return enCurso.then(() => sincronizar(modo));
    repetir = true;
    return enCurso;
  }
  const trabajo = () => pasada(modo);
  enCurso = (navigator.locks ? navigator.locks.request('hoshi-sync', trabajo) : trabajo())
    .then(() => {
      espera = CADA;
      return true;
    })
    .catch((e) => {
      const tipo = e instanceof ErrorServidor ? e.tipo : 'error';
      if (tipo === 'error') console.error('Sincronización:', e);
      cambiarFase({ sin_conexion: 'desconectado', no_autorizado: 'no_autorizado', version: 'version' }[tipo] ?? 'error');
      espera = Math.min(espera * 2, MAX_ESPERA);
      repetir = false;
      return false;
    })
    .finally(() => {
      enCurso = null;
      programar();
      if (repetir) {
        repetir = false;
        sincronizar();
      }
    });
  return enCurso;
}

function programar(ms = espera) {
  clearTimeout(reloj);
  // iOS para los temporizadores con la app cerrada: al volver a ella se sincroniza de todas formas
  reloj = setTimeout(() => {
    if (document.visibilityState === 'visible') sincronizar();
    else programar();
  }, ms);
}

/** La pide el usuario con el botón de Ajustes: al acabar, siempre avisa. */
export function sincronizarAhora() {
  avisar = 'siempre';
  return sincronizar();
}

let iniciado = false;
/** Arranca la sincronización automática (una sola vez, desde main.jsx). */
export function iniciarSync() {
  if (iniciado) return;
  iniciado = true;
  const ahora = () => {
    espera = CADA;
    avisar ??= 'pausado';
    sincronizar();
  };
  ahora();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && ahora());
  window.addEventListener('online', ahora);

  // Tras un cambio local. Con el PC apagado no se insiste: ya hay un reintento programado
  let ultimo;
  liveQuery(() => db.syncQueue.toArray().then((q) => q.map((p) => p.sello).join()))
    .subscribe({
      next: (sellos) => {
        if (sellos && ultimo !== undefined && sellos !== ultimo && estado.fase !== 'desconectado') programar(TRAS_CAMBIO);
        ultimo = sellos;
      },
      error: () => {},
    });
}

/**
 * Espera a la sincronización en marcha, si la hay (como mucho 5 segundos).
 * La penalización del Sistema la usa: quizá las misiones se marcaron en otro dispositivo.
 */
export const esperarSync = () => Promise.race([enCurso, new Promise((ok) => setTimeout(ok, 5000))]);

// ---------- Vincular y desvincular ----------

/**
 * Vincula este dispositivo con un código. Devuelve true si hay que preguntar qué hacer
 * con los datos (el servidor ya tenía otros).
 */
export async function vincular(servidor, codigo, nombre) {
  await comprobar(servidor);
  const r = await llamar({ servidor }, '/devices/register', { codigo, nombre }, 15_000);
  const sinDecidir = !r.vacio;
  await encolarTodo(false);
  await db.transaction('rw', db.syncMeta, async () => {
    await db.syncMeta.clear();
    await db.syncMeta.bulkPut([
      { key: 'vinculo', value: { servidor, token: r.token, id: r.id, nombre, sinDecidir } },
      { key: 'cursor', value: 0 },
      { key: 'epoca', value: r.epoca },
    ]);
  });
  if (!sinDecidir) sincronizarAhora();
  return sinDecidir;
}

/** Qué hacer con los datos de un dispositivo recién vinculado: 'reemplazar' o 'fusionar'. */
export async function decidirInicio(opcion) {
  if (opcion === 'fusionar') await encolarTodo(true);
  avisar = 'siempre';
  const ok = await sincronizar(opcion);
  // Si ha fallado a medias, se podrá volver a elegir
  if (ok) await guardarMeta('vinculo', { ...(await leerVinculo()), sinDecidir: false });
  return ok;
}

/** Deja de sincronizar. Los datos de este dispositivo no se tocan. */
export async function desvincular() {
  const vinculo = await leerVinculo();
  // Se intenta avisar al servidor; si está apagado, se podrá quitar después desde otro dispositivo
  if (vinculo) await llamar(vinculo, '/devices/revoke', { id: vinculo.id }, 5000).catch(() => {});
  await db.transaction('rw', db.syncMeta, db.syncConflicts, async () => {
    await db.syncMeta.clear();
    await db.syncConflicts.clear();
  });
  cambiarFase('reposo');
}

// ---------- Otras acciones de Ajustes ----------

const conVinculo = async (ruta, cuerpo) => llamar(await leerVinculo(), ruta, cuerpo, 15_000);
export const cargarDispositivos = async () => (await conVinculo('/devices')).dispositivos;
export const pedirCodigo = () => conVinculo('/devices/code', {});
export const revocarDispositivo = (id) => conVinculo('/devices/revoke', { id });
export async function copiaEnServidor() {
  const { ultimaCopia } = await conVinculo('/sync/backup', {});
  await guardarMeta('ultimaCopia', ultimaCopia);
}
