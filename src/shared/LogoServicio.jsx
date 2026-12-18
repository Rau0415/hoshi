// Logos de servicios (Netflix, Spotify, Crunchyroll…) para Economía, Calendario,
// Música y Anime. Vienen de Simple Icons (licencia CC0, se pueden usar libremente);
// solo se importan los que usamos, así no pesa la colección entera.
// Las marcas que no están en la colección (Amazon/Prime, Disney+…) se muestran
// con su inicial en el color de la marca.
import {
  siApplemusic, siAppletv, siAudible, siClaude, siCrunchyroll, siDazn, siDiscord, siDuolingo,
  siHbomax, siIcloud, siMovistar, siNetflix, siPatreon, siPlaystation, siSpotify,
  siSteam, siTwitch, siYoutube, siYoutubemusic,
} from 'simple-icons';
import styles from './LogoServicio.module.css';

// Palabras con las que se reconoce cada servicio en el nombre que escribe el usuario
// (sin tildes ni mayúsculas). El orden importa: "youtube music" antes que "youtube".
const SERVICIOS = [
  { claves: ['crunchyroll'], icono: siCrunchyroll },
  { claves: ['netflix'], icono: siNetflix },
  { claves: ['spotify'], icono: siSpotify },
  { claves: ['youtube music', 'yt music'], icono: siYoutubemusic },
  { claves: ['youtube'], icono: siYoutube },
  { claves: ['apple music'], icono: siApplemusic },
  { claves: ['apple tv'], icono: siAppletv, color: '#e8e8e8' },
  { claves: ['hbo', 'max'], icono: siHbomax, color: '#9a6bff' },
  { claves: ['twitch'], icono: siTwitch },
  { claves: ['playstation', 'ps plus', 'psn'], icono: siPlaystation },
  { claves: ['icloud'], icono: siIcloud },
  { claves: ['discord', 'nitro'], icono: siDiscord },
  { claves: ['duolingo'], icono: siDuolingo },
  { claves: ['audible'], icono: siAudible },
  { claves: ['movistar'], icono: siMovistar },
  { claves: ['dazn'], icono: siDazn },
  { claves: ['steam'], icono: siSteam, color: '#c7d5e0' },
  { claves: ['patreon'], icono: siPatreon, color: '#ff424d' },
  { claves: ['claude', 'anthropic'], icono: siClaude },
  // Sin logo en la colección: inicial con el color de la marca
  { claves: ['prime', 'amazon'], inicial: 'a', color: '#1aa1ff' },
  { claves: ['disney'], inicial: 'D', color: '#3d6bff' },
  { claves: ['xbox', 'game pass'], inicial: 'X', color: '#2ca243' },
  { claves: ['chatgpt', 'openai'], inicial: 'G', color: '#10a37f' },
  { claves: ['filmin'], inicial: 'F', color: '#ff5a5f' },
];

const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Busca el servicio por su nombre ("Netflix Premium" → Netflix) o null si no se conoce. */
export function buscarServicio(nombre) {
  const n = normalizar(nombre ?? '');
  return SERVICIOS.find((s) => s.claves.some((c) => n.includes(c))) ?? null;
}

/**
 * Logo de un servicio dentro de un círculo oscuro.
 * - `nombre`: nombre libre del servicio; si no se conoce, se usa `alternativa`.
 * - `tamano`: lado en px. `suelto`: solo el dibujo, sin círculo (para botones).
 * - `color`: color fijo del dibujo (si no, el de la marca).
 * - `conInicial`: si el servicio no se conoce (p. ej. "Gym"), su inicial en ese color.
 */
export default function LogoServicio({ nombre, tamano = 40, suelto = false, alternativa = null, color: colorFijo, conInicial }) {
  let s = buscarServicio(nombre);
  if (!s && conInicial && nombre) s = { inicial: nombre.trim().charAt(0).toUpperCase(), color: conInicial };
  if (!s) return alternativa;

  const color = colorFijo ?? s.color ?? `#${s.icono?.hex}`;
  const dibujo = s.icono ? (
    <svg viewBox="0 0 24 24" width={suelto ? tamano : tamano * 0.55} height={suelto ? tamano : tamano * 0.55}
      fill={color} aria-hidden="true">
      <path d={s.icono.path} />
    </svg>
  ) : (
    <span className={styles.inicial} style={{ fontSize: tamano * 0.5, color }}>{s.inicial}</span>
  );

  if (suelto) return dibujo;
  return (
    <span className={styles.logo} style={{ width: tamano, height: tamano, '--color': color }} aria-hidden="true">
      {dibujo}
    </span>
  );
}
