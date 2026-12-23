// Lógica de datos del apartado Anime: lista, estados, progreso,
// actualización desde AniList y portadas guardadas en el dispositivo.
import { format } from 'date-fns';
import { db } from '../../db/db.js';
import { actualizarVarios, aFicha, buscarSecuelas } from './anilist.js';
import listaInicial from './listaInicial.json';
import listaPendientes from './listaPendientes.json';

// ---------- Estados ----------

export const ESTADOS = [
  { id: 'viendo', nombre: 'Viendo' },
  { id: 'aldia', nombre: 'Al día' },
  { id: 'pendiente', nombre: 'Pendiente' },
  { id: 'terminado', nombre: 'Terminado' },
  { id: 'abandonado', nombre: 'Abandonado' },
];

export const nombreEstado = (id) => ESTADOS.find((e) => e.id === id)?.nombre ?? id;

// ---------- Episodios ----------

/**
 * Cuántos episodios se han emitido ya de la temporada enlazada.
 * Si la fecha del "próximo" ya pasó (datos sin refrescar), ese episodio cuenta como emitido.
 */
export function episodiosEmitidos(a) {
  switch (a.emision) {
    case 'NOT_YET_RELEASED':
      return 0;
    case 'RELEASING':
    case 'HIATUS':
      if (a.proximo) return a.proximo.fecha <= Date.now() ? a.proximo.episodio : a.proximo.episodio - 1;
      return a.episodios ?? a.progreso;
    default: // FINISHED, CANCELLED
      return a.episodios ?? a.progreso;
  }
}

/** ¿Hay un episodio nuevo sin ver? (solo para las series que llevas "al día") */
export const hayNuevo = (a) => a.estado === 'aldia' && episodiosEmitidos(a) > a.progreso;

// ---------- Lista ----------

/** Todos los animes, los últimos tocados primero. */
export async function cargarAnimes() {
  const todos = await db.animes.toArray();
  return todos.sort((a, b) => b.updatedAt - a.updatedAt);
}

export const cargarAnime = (id) => db.animes.get(id);

/** Añade un anime desde un resultado de AniList. Si ya estaba, devuelve su id. */
export async function anadirAnime(media, estado = 'pendiente') {
  const existente = await db.animes.get({ anilistId: media.id });
  if (existente) return existente.id;
  const ahora = Date.now();
  const id = await db.animes.add({
    ...aFicha(media),
    temporada: null,
    estado,
    progreso: 0,
    nota: '',
    portada: null,
    createdAt: ahora,
    updatedAt: ahora,
  });
  descargarPortadas(); // en segundo plano
  return id;
}

/** Devuelve cuántos episodios ha saltado el progreso, para preguntar si se acaban de ver. */
export async function cambiarEstado(id, estado) {
  const a = await db.animes.get(id);
  const cambios = { estado, updatedAt: Date.now() };
  // Al marcar Terminado o Al día, el progreso salta a lo emitido
  if (estado === 'terminado' || estado === 'aldia') cambios.progreso = Math.max(a.progreso, episodiosEmitidos(a));
  await db.animes.update(id, cambios);
  return Math.max(0, (cambios.progreso ?? a.progreso) - a.progreso);
}

// Episodios vistos cada día ({ 'YYYY-MM-DD': n }), para el resumen semanal
function sumarVistos(a, n) {
  const hoy = format(new Date(), 'yyyy-MM-dd');
  return { ...a.vistos, [hoy]: Math.max(0, (a.vistos?.[hoy] ?? 0) + n) };
}

/** Cuenta como vistos hoy los episodios que se marcaron de golpe al cambiar el estado. */
export const contarVistosHoy = (id, n) =>
  db.transaction('rw', db.animes, async () => {
    const a = await db.animes.get(id);
    if (a) await db.animes.update(id, { vistos: sumarVistos(a, n) });
  });

/**
 * Cambia el progreso y ajusta el estado solo cuando tiene sentido:
 * - llegar al último episodio de una serie terminada → Terminado
 * - alcanzar lo emitido en una serie en emisión → Al día
 * - empezar una pendiente → Viendo
 */
export async function cambiarProgreso(id, nuevo) {
  const a = await db.animes.get(id);
  const maximo = a.episodios ?? Infinity;
  const progreso = Math.max(0, Math.min(nuevo, maximo));
  const emitidos = episodiosEmitidos(a);
  let estado = a.estado;

  if (['viendo', 'aldia', 'pendiente'].includes(estado)) {
    if (a.emision === 'FINISHED' && a.episodios && progreso >= a.episodios) estado = 'terminado';
    else if (a.emision !== 'FINISHED' && progreso >= emitidos && emitidos > 0) estado = 'aldia';
    else if (progreso > 0) estado = 'viendo';
  }
  await db.animes.update(id, { progreso, estado, vistos: sumarVistos(a, progreso - a.progreso), updatedAt: Date.now() });
  return estado;
}

export const sumarEpisodio = async (id) => cambiarProgreso(id, (await db.animes.get(id)).progreso + 1);

export const guardarNota = (id, nota) => db.animes.update(id, { nota });
export const borrarAnime = (id) => db.animes.delete(id);

// ---------- Actualización desde AniList ----------

const CLAVE_ACTUALIZACION = 'anime.ultimaActualizacion';
const CADA = 6 * 60 * 60 * 1000; // como mucho, una vez cada 6 horas

/**
 * Pide a AniList los datos nuevos (próximo episodio, episodios, enlace…) de las
 * series que no están terminadas de emitir. Una sola petición para toda la lista.
 * Devuelve true si se ha actualizado algo.
 */
export async function refrescar({ forzar = false } = {}) {
  if (!navigator.onLine) return false;
  const ultima = (await db.settings.get(CLAVE_ACTUALIZACION))?.value ?? 0;
  if (!forzar && Date.now() - ultima < CADA) return false;

  const animes = await db.animes.toArray();
  const pendientes = animes.filter(
    (a) => a.estado !== 'abandonado' && !['FINISHED', 'CANCELLED'].includes(a.emision)
  );
  if (pendientes.length) {
    const medias = await actualizarVarios(pendientes.map((a) => a.anilistId));
    await db.transaction('rw', db.animes, async () => {
      for (const media of medias) {
        const a = pendientes.find((x) => x.anilistId === media.id);
        // eslint-disable-next-line no-unused-vars
        const { titulo, ...nuevos } = aFicha(media); // el título lo mantenemos (es el de la serie)
        await db.animes.update(a.id, { ...nuevos, crunchyrollUrl: nuevos.crunchyrollUrl ?? a.crunchyrollUrl });
      }
    });
  }
  try {
    await pasarATemporadaNueva(await db.animes.toArray());
  } catch {
    // Si AniList falla aquí, se intentará en la próxima actualización
  }
  await db.settings.put({ key: CLAVE_ACTUALIZACION, value: Date.now() });
  return true;
}

/**
 * Temporadas nuevas: si una serie Terminada o Al día tiene vista entera su temporada
 * (ya emitida) y en AniList aparece la siguiente, la ficha pasa a esa temporada con el
 * progreso a 0: "Al día" si está anunciada o en emisión (al estrenarse, sus episodios
 * salen en "Episodios por ver") o "Pendiente" si ya terminó de emitirse.
 * El título (el de la serie) y la nota se conservan.
 */
async function pasarATemporadaNueva(animes) {
  const vistas = animes.filter(
    (a) =>
      ['terminado', 'aldia'].includes(a.estado) &&
      ['FINISHED', 'CANCELLED'].includes(a.emision) &&
      a.episodios &&
      a.progreso >= a.episodios
  );
  if (!vistas.length) return;

  const secuelas = await buscarSecuelas(vistas.map((a) => a.anilistId));
  // Solo las que no están ya en la lista como ficha aparte
  const enLista = new Set(animes.map((a) => a.anilistId));
  const nuevas = [...new Set(Object.values(secuelas))].filter((id) => !enLista.has(id));
  if (!nuevas.length) return;

  const medias = await actualizarVarios(nuevas);
  await db.transaction('rw', db.animes, async () => {
    for (const a of vistas) {
      const media = medias.find((m) => m.id === secuelas[a.anilistId]);
      if (!media) continue;
      // Anunciada o en emisión → Al día (esperando episodios).
      // Ya emitida entera, aunque sea de hace años (p. ej. Naruto → Shippuden) → Pendiente.
      const estado = ['NOT_YET_RELEASED', 'RELEASING', 'HIATUS'].includes(media.status) ? 'aldia' : 'pendiente';
      const { titulo, ...nuevos } = aFicha(media);
      await db.animes.update(a.id, {
        ...nuevos,
        temporada: titulo, // el nombre de la temporada nueva
        crunchyrollUrl: nuevos.crunchyrollUrl ?? a.crunchyrollUrl,
        portada: null, // se descarga la portada de la temporada nueva
        progreso: 0,
        estado,
        updatedAt: Date.now(),
      });
    }
  });
  descargarPortadas();
}

let descargando = false;

/** Descarga las portadas que falten y las guarda como Blob (para verlas sin conexión). */
export async function descargarPortadas() {
  if (descargando || !navigator.onLine) return;
  descargando = true;
  try {
    const sinPortada = (await db.animes.toArray()).filter((a) => !a.portada && a.portadaUrl);
    for (const a of sinPortada) {
      try {
        // no-store: si el navegador ya mostró la portada en un <img>, su copia en caché
        // no lleva el permiso CORS y fetch fallaría; así se pide una copia nueva.
        const r = await fetch(a.portadaUrl, { cache: 'no-store' });
        if (r.ok) await db.animes.update(a.id, { portada: await r.blob() });
      } catch {
        // sin conexión o imagen caída: se reintentará la próxima vez
      }
    }
  } finally {
    descargando = false;
  }
}

// ---------- Lista inicial del usuario ----------

const CLAVE_LISTA_INICIAL = 'anime.listaInicial';

/**
 * La primera vez que se abre el apartado, carga la lista de animes del usuario
 * (listaInicial.json). Solo una vez: después, la lista es la que el usuario gestione.
 */
export async function cargarListaInicial() {
  if (listaInicial.length === 0) return;
  await db.transaction('rw', db.animes, db.settings, async () => {
    if (await db.settings.get(CLAVE_LISTA_INICIAL)) return;
    if ((await db.animes.count()) === 0) {
      const ahora = Date.now();
      await db.animes.bulkAdd(
        listaInicial.map((a, i) => ({
          nota: '', // por defecto; la lista puede traer su propia nota
          ...a,
          portada: null,
          createdAt: ahora,
          updatedAt: ahora - i, // conserva el orden de la lista
        }))
      );
    }
    await db.settings.put({ key: CLAVE_LISTA_INICIAL, value: true });
  });
}

// ---------- Animes pendientes del usuario ----------

const CLAVE_LISTA_PENDIENTES = 'anime.listaPendientes';

/**
 * Añade una sola vez los animes que el usuario quiere ver (listaPendientes.json) como
 * Pendientes, en su primera temporada. Se saltan los que ya estén en la lista.
 * Se hace aparte de la lista inicial porque en el iPhone esa ya se cargó.
 */
export async function cargarListaPendientes() {
  await db.transaction('rw', db.animes, db.settings, async () => {
    if (await db.settings.get(CLAVE_LISTA_PENDIENTES)) return;
    const ahora = Date.now();
    const nuevos = [];
    for (const [i, a] of listaPendientes.entries()) {
      if (await db.animes.get({ anilistId: a.anilistId })) continue;
      nuevos.push({ nota: '', ...a, portada: null, createdAt: ahora, updatedAt: ahora - 1000 - i });
    }
    if (nuevos.length) await db.animes.bulkAdd(nuevos);
    await db.settings.put({ key: CLAVE_LISTA_PENDIENTES, value: true });
  });
}
