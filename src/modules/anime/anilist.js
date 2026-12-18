// Conexión con AniList: base de datos pública de anime (API GraphQL, sin cuenta).
// GraphQL = se envía una "consulta" que dice exactamente qué campos queremos
// y el servidor devuelve solo esos.
const URL_API = 'https://graphql.anilist.co';

// Campos que pedimos de cada anime
const CAMPOS = `
  id
  title { romaji english }
  format
  status
  episodes
  seasonYear
  coverImage { large }
  nextAiringEpisode { episode airingAt }
  externalLinks { site url }
`;

async function consultar(query, variables) {
  const respuesta = await fetch(URL_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (respuesta.status === 429) throw new Error('AniList está saturado. Prueba en un minuto.');
  if (!respuesta.ok) throw new Error('No se pudo conectar con AniList.');
  const json = await respuesta.json();
  if (json.errors) throw new Error(json.errors[0]?.message ?? 'Error de AniList');
  return json.data;
}

/** Convierte un "Media" de AniList en los campos que guardamos en Hoshi. */
export function aFicha(media) {
  return {
    anilistId: media.id,
    titulo: media.title.english || media.title.romaji,
    episodios: media.episodes ?? null,
    emision: media.status, // FINISHED | RELEASING | NOT_YET_RELEASED | CANCELLED | HIATUS
    proximo: media.nextAiringEpisode
      ? { episodio: media.nextAiringEpisode.episode, fecha: media.nextAiringEpisode.airingAt * 1000 }
      : null,
    crunchyrollUrl: media.externalLinks?.find((l) => l.site === 'Crunchyroll')?.url ?? null,
    portadaUrl: media.coverImage?.large ?? null,
  };
}

/** Busca animes por nombre (máx. 15 resultados). */
export async function buscarAnimes(texto) {
  const data = await consultar(
    `query($s: String) {
      Page(perPage: 15) {
        media(type: ANIME, search: $s, sort: [SEARCH_MATCH, POPULARITY_DESC]) { ${CAMPOS} }
      }
    }`,
    { s: texto }
  );
  return data.Page.media;
}

/** Datos actualizados de varios animes en una sola petición (máx. 50 por llamada). */
export async function actualizarVarios(ids) {
  const resultado = [];
  for (let i = 0; i < ids.length; i += 50) {
    const data = await consultar(
      `query($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids) { ${CAMPOS} } } }`,
      { ids: ids.slice(i, i + 50) }
    );
    resultado.push(...data.Page.media);
  }
  return resultado;
}

// Formatos que cuentan como "temporada" de una serie (no películas ni especiales).
// null = AniList aún no sabe el formato (secuela recién anunciada).
const FORMATOS_SERIE = ['TV', 'TV_SHORT', 'ONA', null];

/**
 * Para cada anime, la siguiente temporada (SEQUEL) si existe: devuelve { idAnime: idSecuela }.
 * Si la secuela directa es una película o un especial, se mira la secuela de esta (un nivel más).
 */
export async function buscarSecuelas(ids) {
  const NODO = 'id type format';
  const resultado = {};
  for (let i = 0; i < ids.length; i += 25) {
    const data = await consultar(
      `query($ids: [Int]) { Page(perPage: 25) { media(id_in: $ids) {
        id
        relations { edges { relationType node {
          ${NODO}
          relations { edges { relationType node { ${NODO} } } }
        } } }
      } } }`,
      { ids: ids.slice(i, i + 25) }
    );
    for (const media of data.Page.media) {
      const secuelas = (m) =>
        (m.relations?.edges ?? []).filter((e) => e.relationType === 'SEQUEL' && e.node.type === 'ANIME');
      for (const e of secuelas(media)) {
        if (FORMATOS_SERIE.includes(e.node.format)) {
          resultado[media.id] = e.node.id;
          break;
        }
        // Película o especial en medio: se mira su secuela
        const siguiente = secuelas(e.node).find((e2) => FORMATOS_SERIE.includes(e2.node.format));
        if (siguiente) {
          resultado[media.id] = siguiente.node.id;
          break;
        }
      }
    }
  }
  return resultado;
}
