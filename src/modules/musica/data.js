// Lógica de datos del apartado Música: canciones y playlists guardadas por link.
// Al guardar, se crea al momento y se completa con título, artista y portada
// (Spotify, Apple Music, YouTube o, si no, microlink).
import { db } from '../../db/db.js';
import playlistsIniciales from './playlistsIniciales.json';

// ---------- Links ----------

export const PLATAFORMAS = {
  spotify: { nombre: 'Spotify', color: '#1ed760' },
  youtube: { nombre: 'YouTube', color: '#ff3d3d' },
  apple: { nombre: 'Apple Music', color: '#fa5c74' },
  otra: { nombre: 'Web', color: '#b9a7d9' },
};

/** Devuelve la URL limpia (con https://) o null si no es un link. */
export function normalizarUrl(texto) {
  let t = String(texto).trim();
  const dentro = t.match(/https?:\/\/\S+/i);
  if (dentro) t = dentro[0];
  if (!/^https?:\/\//i.test(t)) t = `https://${t}`;
  try {
    const url = new URL(t);
    if (!url.hostname.includes('.')) return null;
    // Spotify añade "?si=…" a cada enlace compartido: se quita para detectar repetidos
    if (url.hostname === 'open.spotify.com') url.search = '';
    return url.href;
  } catch {
    return null;
  }
}

function plataformaDe(url) {
  const h = new URL(url).hostname;
  if (h.endsWith('spotify.com') || h === 'spotify.link') return 'spotify';
  if (h.endsWith('youtube.com') || h === 'youtu.be') return 'youtube';
  if (h.endsWith('music.apple.com')) return 'apple';
  return 'otra';
}

/** Canción o playlist según el link (los álbumes cuentan como playlist). */
function tipoDe(url) {
  const u = new URL(url);
  if (/\/(playlist|album)\//.test(u.pathname)) {
    // En Apple Music, un link de álbum con "?i=" es una canción concreta del álbum
    if (u.hostname.endsWith('music.apple.com') && u.searchParams.get('i')) return 'cancion';
    return 'playlist';
  }
  if (u.pathname === '/playlist' && u.searchParams.get('list')) return 'playlist'; // YouTube
  return 'cancion';
}

// ---------- Datos automáticos ----------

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

// Portada de iTunes en más resolución (vienen a 100x100)
const portadaGrande = (u) => u?.replace(/\/\d+x\d+bb\./, '/600x600bb.');

/** Busca título, artista y portada. Devuelve null si no consigue nada. */
export async function buscarDatos(url, plataforma) {
  const enc = encodeURIComponent(url);

  if (plataforma === 'spotify') {
    const s = await pedirJson(`https://open.spotify.com/oembed?url=${enc}`);
    if (s?.title) return { titulo: s.title, artista: '', portada: s.thumbnail_url ?? null };
  }

  if (plataforma === 'apple') {
    // El id de la canción va en "?i=", el del álbum o playlist al final de la ruta
    const u = new URL(url);
    const id = u.searchParams.get('i') ?? u.pathname.match(/(\d+)\/?$/)?.[1];
    if (id) {
      const a = await pedirJson(`https://itunes.apple.com/lookup?id=${id}&country=es`);
      const r = a?.results?.[0];
      if (r) {
        return {
          titulo: r.trackName ?? r.collectionName,
          artista: r.artistName ?? '',
          portada: portadaGrande(r.artworkUrl100),
        };
      }
    }
  }

  const n = await pedirJson(`https://noembed.com/embed?url=${enc}`);
  if (n && !n.error && n.title) {
    return { titulo: n.title, artista: n.author_name ?? '', portada: n.thumbnail_url ?? null };
  }

  const m = await pedirJson(`https://api.microlink.io/?url=${enc}`);
  if (m?.status === 'success' && m.data?.title) {
    return { titulo: m.data.title, artista: m.data.author ?? '', portada: m.data.image?.url ?? null };
  }
  return null;
}

// ---------- Canciones y playlists ----------

// Título mientras llegan los datos: el nombre de la web (p. ej. "spotify.com")
const tituloProvisional = (url) => new URL(url).hostname.replace(/^(www|open|music|m)\./, '');

/** Canciones por estado, o playlists (estado null). */
export async function cargarLista(vista) {
  const filas =
    vista === 'playlists'
      ? await db.canciones.where('tipo').equals('playlist').toArray()
      : await db.canciones.where('estado').equals(vista).toArray();
  return filas.sort((a, b) =>
    vista === 'escuchada' ? (b.escuchadaEn ?? 0) - (a.escuchadaEn ?? 0) : b.createdAt - a.createdAt,
  );
}

export async function contar() {
  const [pendiente, escuchada, playlists] = await Promise.all([
    db.canciones.where('estado').equals('pendiente').count(),
    db.canciones.where('estado').equals('escuchada').count(),
    db.canciones.where('tipo').equals('playlist').count(),
  ]);
  return { pendiente, escuchada, playlists };
}

export const cargarCancion = (id) => db.canciones.get(id);

/**
 * Guarda un link y, en segundo plano, busca sus datos.
 * Devuelve { id, tipo } o { repetida } si ya estaba guardado.
 */
export async function guardar(url) {
  const repetida = await db.canciones.filter((c) => c.url === url).first();
  if (repetida) return { repetida };

  const plataforma = plataformaDe(url);
  const tipo = tipoDe(url);
  const id = await db.canciones.add({
    url,
    tipo,
    estado: tipo === 'cancion' ? 'pendiente' : null,
    titulo: tituloProvisional(url),
    artista: '',
    portada: null,
    plataforma,
    escuchadaEn: null,
    createdAt: Date.now(),
  });

  completarDatos(id); // sin esperar: se completa cuando llegan los datos
  return { id, tipo };
}

/** Rellena los datos (sin pisar el título o el artista si el usuario los ha cambiado). */
export async function completarDatos(id) {
  const c = await db.canciones.get(id);
  if (!c) return false;
  const datos = await buscarDatos(c.url, c.plataforma);
  if (!datos) return false;
  const actual = await db.canciones.get(id);
  if (!actual) return false;
  await db.canciones.update(id, {
    titulo: actual.titulo === tituloProvisional(actual.url) ? datos.titulo : actual.titulo,
    artista: actual.artista || datos.artista,
    portada: datos.portada ?? actual.portada,
  });
  return true;
}

export const editar = (id, cambios) =>
  db.canciones.update(id, { titulo: cambios.titulo.trim(), artista: cambios.artista.trim() });

export const alternarEscuchada = (c) =>
  db.canciones.update(c.id, c.estado === 'escuchada'
    ? { estado: 'pendiente', escuchadaEn: null }
    : { estado: 'escuchada', escuchadaEn: Date.now() });

export const borrar = (id) => db.canciones.delete(id);

// ---------- Buscar canciones por nombre (catálogo de Apple / iTunes) ----------
// La búsqueda de Spotify necesita servidor o la cuenta del usuario; la de iTunes es
// pública y permite CORS. Las canciones buscadas se abren en Spotify con su búsqueda
// (o con su link exacto si el usuario lo pega después en la ficha).

/** Busca canciones por nombre o artista. Devuelve [] si no hay conexión. */
export async function buscarCanciones(texto) {
  const q = encodeURIComponent(texto.trim());
  const r = await pedirJson(`https://itunes.apple.com/search?term=${q}&entity=song&limit=15&country=es`);
  return (r?.results ?? [])
    .filter((x) => x.trackViewUrl)
    .map((x) => {
      const url = new URL(x.trackViewUrl);
      url.searchParams.delete('uo'); // parámetro de seguimiento de iTunes
      return {
        url: url.href,
        titulo: x.trackName,
        artista: x.artistName ?? '',
        album: x.collectionName ?? '',
        portada: portadaGrande(x.artworkUrl100),
      };
    });
}

/** Guarda una canción encontrada en la búsqueda. Devuelve { id } o { repetida }. */
export async function guardarBuscada(r) {
  const repetida = await db.canciones.filter((c) => c.url === r.url).first();
  if (repetida) return { repetida };
  const id = await db.canciones.add({
    url: r.url,
    tipo: 'cancion',
    estado: 'pendiente',
    titulo: r.titulo,
    artista: r.artista,
    portada: r.portada,
    plataforma: 'apple',
    spotifyUrl: null, // el usuario puede pegarlo después en la ficha
    escuchadaEn: null,
    createdAt: Date.now(),
  });
  return { id };
}

/** Plataforma con la que se muestra (si se pegó su link de Spotify, Spotify). */
export const plataformaVisible = (c) => (c.spotifyUrl ? 'spotify' : c.plataforma);

/** Link para compartir y abrir: el de Spotify si se pegó, si no el original. */
export const linkPrincipal = (c) => c.spotifyUrl ?? c.url;

/** Link de Spotify: el de la canción, o su búsqueda en Spotify si no se tiene. */
export function linkSpotify(c) {
  if (c.plataforma === 'spotify') return c.url;
  if (c.spotifyUrl) return c.spotifyUrl;
  return `https://open.spotify.com/search/${encodeURIComponent(`${c.titulo} ${c.artista ?? ''}`.trim())}`;
}

/** Guarda el link de Spotify de una canción buscada. Devuelve false si no es un link de Spotify. */
export async function guardarLinkSpotify(id, texto) {
  const url = normalizarUrl(texto);
  if (!url || plataformaDe(url) !== 'spotify') return false;
  await db.canciones.update(id, { spotifyUrl: url });
  return true;
}

/** Link del reproductor oficial para ver una playlist dentro de Hoshi (o null). */
export function reproductorDe(c) {
  const u = new URL(c.url);
  if (c.plataforma === 'spotify') {
    const m = u.pathname.match(/\/(playlist|album)\/([A-Za-z0-9]+)/);
    if (m) return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`, alto: 452 };
  }
  if (c.plataforma === 'youtube' && u.searchParams.get('list')) {
    return { src: `https://www.youtube.com/embed/videoseries?list=${u.searchParams.get('list')}`, alto: 240 };
  }
  return null;
}

// ---------- Playlists del usuario ----------

/**
 * Añade las playlists del usuario (playlistsIniciales.json) la primera vez que se abre
 * el apartado. La marca 'musica.playlistsIniciales' en settings evita repetirlo
 * (así, si borra alguna, no vuelve a aparecer).
 */
export async function cargarPlaylistsIniciales() {
  const hecho = await db.settings.get('musica.playlistsIniciales');
  if (hecho) return;
  await db.transaction('rw', db.canciones, db.settings, async () => {
    if (await db.settings.get('musica.playlistsIniciales')) return;
    const ahora = Date.now();
    for (const [i, p] of playlistsIniciales.entries()) {
      const existe = await db.canciones.filter((c) => c.url === p.url).first();
      if (existe) continue;
      await db.canciones.add({
        syncId: `playlist:${p.url}`, // el mismo en todos los dispositivos
        url: p.url,
        tipo: 'playlist',
        estado: null,
        titulo: p.titulo ?? tituloProvisional(p.url),
        artista: '',
        portada: p.portada,
        plataforma: 'spotify',
        escuchadaEn: null,
        // En el mismo orden en que las pasó el usuario (la primera, arriba)
        createdAt: ahora - i,
      });
    }
    await db.settings.put({ key: 'musica.playlistsIniciales', value: true });
  });
}
