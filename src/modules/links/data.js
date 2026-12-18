// Lógica de datos del apartado Links: cada link es una carta de Greed Island.
// Al guardar, la carta se crea al momento y luego se completa con el título y la
// miniatura que devuelven noembed o microlink (si hay conexión).
import { db } from '../../db/db.js';

// ---------- Categorías (según el dominio) ----------

// Dominios de tiendas (para Tiendas y Wish list)
const TIENDAS = [
  'amazon.es', 'amazon.com', 'aliexpress.com', 'ebay.es', 'ebay.com', 'shein.com', 'zalando.es',
  'pccomponentes.com', 'wallapop.com', 'decathlon.es', 'zara.com', 'pullandbear.com', 'bershka.com',
  'nike.com', 'adidas.es', 'elcorteingles.es', 'mediamarkt.es', 'temu.com', 'vinted.es',
];

// color: borde de textura de la caja inferior de la carta
export const CATEGORIAS = [
  { id: 'video', nombre: 'Vídeo', codigo: 'VID', color: '#c2264b',
    dominios: ['youtube.com', 'youtu.be', 'vimeo.com', 'twitch.tv', 'dailymotion.com'] },
  { id: 'tiktok', nombre: 'TikTok', codigo: 'TIK', color: '#1fb5c4',
    dominios: ['tiktok.com'] },
  { id: 'social', nombre: 'Red social', codigo: 'RED', color: '#2f63c9',
    dominios: ['instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'facebook.com', 'threads.net', 'pinterest.com', 'bsky.app'] },
  // Webs de tiendas: la portada de la tienda va a "Tiendas" y un producto concreto a "Wish list"
  { id: 'wishlist', nombre: 'Wish list', codigo: 'WSH', color: '#c94f9a',
    dominios: TIENDAS },
  { id: 'tienda', nombre: 'Tiendas', codigo: 'TND', color: '#d0701c',
    dominios: TIENDAS },
  { id: 'anime', nombre: 'Anime', codigo: 'ANI', color: '#7a3fc4',
    dominios: ['crunchyroll.com', 'myanimelist.net', 'anilist.co', 'mangadex.org', 'mangaplus.shueisha.co.jp'] },
  { id: 'web', nombre: 'Web', codigo: 'WEB', color: '#5b6470', dominios: [] },
];

export const categoriaPorId = (id) => CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS.at(-1);

/** Devuelve la URL normalizada (con https://) o null si no es un link válido. */
export function normalizarUrl(texto) {
  let t = String(texto).trim();
  // Si se pega un texto con un link dentro, se coge el primero
  const dentro = t.match(/https?:\/\/\S+/i);
  if (dentro) t = dentro[0];
  if (!/^https?:\/\//i.test(t)) t = `https://${t}`;
  try {
    const url = new URL(t);
    if (!url.hostname.includes('.')) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Dominio sin "www." (p. ej. "youtube.com"). */
export const dominioDe = (url) => new URL(url).hostname.replace(/^www\.|^m\./, '');

function categoriaDe(url) {
  const dominio = dominioDe(url);
  const c = CATEGORIAS.find((cat) =>
    cat.dominios.some((d) => dominio === d || dominio.endsWith(`.${d}`)),
  );
  if (!c) return 'web';
  // En una tienda: si el link lleva a una página concreta (un producto), es para la Wish list;
  // si es la portada de la tienda, va a Tiendas
  if (c.id === 'wishlist') {
    // Los trozos de idioma ("/es/", "/es-es/") no cuentan: "zara.com/es/" sigue siendo la portada
    const trozos = new URL(url).pathname.split('/').filter(Boolean);
    const soloIdioma = trozos.every((t) => /^[a-z]{2}([-_][a-z]{2})?$/i.test(t));
    return soloIdioma ? 'tienda' : 'wishlist';
  }
  return c.id;
}

// ---------- Título y miniatura automáticos ----------

// Pide un JSON con un límite de tiempo (para no quedarse esperando sin conexión)
async function pedirJson(url, ms = 7000) {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), ms);
  try {
    const r = await fetch(url, { signal: control.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(temporizador);
  }
}

/**
 * Busca título, descripción y miniatura de un link.
 * 1.º noembed (YouTube, TikTok, X, Vimeo… sin límite); 2.º microlink (cualquier web, ~5 al día).
 * Devuelve null si no consigue nada.
 */
export async function buscarDatos(url) {
  const n = await pedirJson(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
  if (n && !n.error && n.title) {
    return {
      titulo: n.title,
      descripcion: n.author_name ? `${n.author_name} · ${n.provider_name ?? ''}`.trim() : n.provider_name ?? '',
      imagen: n.thumbnail_url ?? null,
    };
  }
  const m = await pedirJson(`https://api.microlink.io/?url=${encodeURIComponent(url)}`);
  if (m?.status === 'success' && m.data?.title) {
    return {
      titulo: m.data.title,
      descripcion: m.data.description ?? '',
      imagen: m.data.image?.url ?? m.data.logo?.url ?? null,
    };
  }
  return null;
}

// ---------- Cartas ----------

/** Cartas pendientes o vistas, de la más reciente a la más antigua. */
export async function cargarLinks(estado) {
  const filas = await db.links.where('estado').equals(estado).toArray();
  return filas.sort((a, b) =>
    estado === 'vista' ? (b.vistaEn ?? 0) - (a.vistaEn ?? 0) : b.createdAt - a.createdAt,
  );
}

export const cargarLink = (id) => db.links.get(id);

/** Cuántas cartas hay en cada estado. */
export async function contarLinks() {
  const [pendientes, vistas] = await Promise.all([
    db.links.where('estado').equals('pendiente').count(),
    db.links.where('estado').equals('vista').count(),
  ]);
  return { pendientes, vistas };
}

/**
 * Guarda un link como carta nueva y, en segundo plano, busca su título y miniatura.
 * Devuelve { id } o { repetida } si ese link ya estaba guardado.
 */
export async function guardarLink(url) {
  const repetida = await db.links.filter((l) => l.url === url).first();
  if (repetida) return { repetida };

  const dominio = dominioDe(url);
  const id = await db.transaction('rw', db.links, async () => {
    const ultima = await db.links.orderBy('numero').last();
    return db.links.add({
      numero: (ultima?.numero ?? 0) + 1,
      url,
      titulo: dominio,
      descripcion: '',
      imagen: null,
      categoria: categoriaDe(url),
      dominio,
      estado: 'pendiente',
      vistaEn: null,
      createdAt: Date.now(),
    });
  });

  // Sin esperar: la carta ya se ve y se completa cuando llegan los datos
  completarDatos(id, url);
  return { id };
}

/** Rellena título, descripción y miniatura (si el usuario no ha cambiado el título). */
export async function completarDatos(id, url) {
  const datos = await buscarDatos(url);
  if (!datos) return false;
  const actual = await db.links.get(id);
  if (!actual) return false;
  await db.links.update(id, {
    titulo: actual.titulo === actual.dominio ? datos.titulo : actual.titulo,
    descripcion: datos.descripcion,
    imagen: datos.imagen,
  });
  return true;
}

export const cambiarTitulo = (id, titulo) => db.links.update(id, { titulo: titulo.trim() });

export const cambiarCategoria = (id, categoria) => db.links.update(id, { categoria });

export const marcarVista = (id) => db.links.update(id, { estado: 'vista', vistaEn: Date.now() });

export const devolverPendiente = (id) => db.links.update(id, { estado: 'pendiente', vistaEn: null });

export const borrarLink = (id) => db.links.delete(id);
