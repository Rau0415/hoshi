// Datos del apartado Ideas: carpetas y las ideas que hay dentro.
// Cada idea apunta a su carpeta por el syncId (igual en todos los dispositivos), no por el id
// local. Si su carpeta ya no existe, la idea sale en "Sin clasificar": nunca se pierde.
import { db } from '../../db/db.js';

export const SIN_CARPETA = 'sin'; // en la ruta: /ideas/carpeta/sin

// Colores para distinguir las carpetas
export const COLORES = [
  { id: 'amarillo', nombre: 'Amarillo', valor: '#e6d935' },
  { id: 'oxido', nombre: 'Óxido', valor: '#e8793f' },
  { id: 'rojo', nombre: 'Rojo', valor: '#f0605f' },
  { id: 'turquesa', nombre: 'Turquesa', valor: '#45c7b4' },
  { id: 'violeta', nombre: 'Violeta', valor: '#b095f2' },
  { id: 'hueso', nombre: 'Hueso', valor: '#ddd5c0' },
];
export const EMOJIS = ['💡', '🎮', '⚔️', '🎨', '✍️', '🎬', '🎵', '💻', '🧳', '🏠', '🎁', '📚'];

export const colorDe = (carpeta) => COLORES.find((c) => c.id === carpeta?.color)?.valor ?? '#ddd5c0';

// ---------- Carpetas ----------

/** Todas las carpetas, por orden de creación, con cuántas ideas tienen y las dos primeras por hacer. */
export async function cargarCarpetas() {
  const [carpetas, ideas] = await Promise.all([db.carpetas.orderBy('createdAt').toArray(), db.ideas.toArray()]);
  const cuentas = new Map([null, ...carpetas.map((c) => c.syncId)].map((id) => [id, { pendientes: 0, hechas: 0, primeras: [] }]));
  for (const i of ordenar(ideas)) {
    const c = cuentas.get(i.carpeta) ?? cuentas.get(null);
    c[i.hecha ? 'hechas' : 'pendientes']++;
    if (!i.hecha && c.primeras.length < 2) c.primeras.push(i.titulo || 'Sin título');
  }
  return {
    carpetas: carpetas.map((c) => ({ ...c, ...cuentas.get(c.syncId) })),
    sinClasificar: cuentas.get(null),
  };
}

export const cargarCarpeta = async (id) => (await db.carpetas.get(id)) ?? null;

export const crearCarpeta = ({ nombre, emoji, color }) =>
  db.carpetas.add({ nombre: nombre.trim(), emoji: emoji.trim(), color, createdAt: Date.now() });

export const cambiarCarpeta = (id, { nombre, emoji, color }) =>
  db.carpetas.update(id, { nombre: nombre.trim(), emoji: emoji.trim(), color });

/** Borra la carpeta, pero no sus ideas: pasan a "Sin clasificar". */
export const borrarCarpeta = (id) =>
  db.transaction('rw', db.carpetas, db.ideas, async () => {
    const carpeta = await db.carpetas.get(id);
    if (!carpeta) return;
    await db.ideas.where('carpeta').equals(carpeta.syncId).modify({ carpeta: null });
    await db.carpetas.delete(id);
  });

/** La carpeta de su juego, solo la primera vez que se abre el apartado. */
export async function cargarCarpetaInicial() {
  if (await db.settings.get('ideas.carpetaInicial')) return;
  await db.transaction('rw', db.carpetas, db.settings, async () => {
    if (await db.settings.get('ideas.carpetaInicial')) return;
    const syncId = 'carpeta:aeternus'; // el mismo en todos los dispositivos
    if (!(await db.carpetas.get({ syncId }))) {
      await db.carpetas.add({ syncId, nombre: 'Aeternus', emoji: '🎮', color: 'amarillo', createdAt: Date.now() });
    }
    await db.settings.put({ key: 'ideas.carpetaInicial', value: true });
  });
}

// ---------- Ideas ----------

// Las fijadas primero y, dentro de cada grupo, las más nuevas arriba
const ordenar = (ideas) => ideas.sort((a, b) => b.fijada - a.fijada || b.createdAt - a.createdAt);

/** Ideas de una carpeta (su syncId) o, con null, las que no tienen carpeta. */
export async function cargarIdeas(carpeta) {
  if (carpeta) return ordenar(await db.ideas.where('carpeta').equals(carpeta).toArray());
  const existentes = new Set((await db.carpetas.toArray()).map((c) => c.syncId));
  return ordenar(await db.ideas.filter((i) => !existentes.has(i.carpeta)).toArray());
}

export const cargarIdea = async (id) => (await db.ideas.get(id)) ?? null;

/** Apunta una idea: la primera línea es el título y el resto, el texto. */
export function crearIdea(escrito, carpeta = null) {
  const [titulo, ...resto] = escrito.trim().split('\n');
  const ahora = Date.now();
  return db.ideas.add({
    titulo: titulo.trim(), texto: resto.join('\n').trim(), carpeta, fijada: false, hecha: false, createdAt: ahora, updatedAt: ahora,
  });
}

/** Cambia algo de una idea (titulo, texto, carpeta, fijada o hecha). */
export const cambiarIdea = (id, cambios) => db.ideas.update(id, { ...cambios, updatedAt: Date.now() });

export const borrarIdea = (id) => db.ideas.delete(id);

// ---------- Buscador ----------

// Sin mayúsculas ni tildes: "espiritu" encuentra "Espíritu"
const plano = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Ideas que contienen todas las palabras buscadas (en el título, el texto o su carpeta). */
export async function buscarIdeas(consulta) {
  const palabras = plano(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  const [ideas, carpetas] = await Promise.all([db.ideas.toArray(), db.carpetas.toArray()]);
  const porId = new Map(carpetas.map((c) => [c.syncId, c]));
  const encontradas = ideas
    .map((i) => ({ ...i, deCarpeta: porId.get(i.carpeta) ?? null }))
    .filter((i) => {
      const donde = plano(`${i.titulo} ${i.texto} ${i.deCarpeta?.nombre ?? ''}`);
      return palabras.every((p) => donde.includes(p));
    });
  return ordenar(encontradas).sort((a, b) => a.hecha - b.hecha);
}
