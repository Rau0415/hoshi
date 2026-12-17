// Fotos de ambiente del apartado Anime (aportadas por el usuario).
// "encuadre" = qué parte de la foto se ve cuando se recorta (object-position).
import espacioDavidLucy from './assets/espacio-david-lucy.jpg';
import gonKillua from './assets/gon-killua.jpg';
import killuaNoche from './assets/killua-noche.jpg';
import killuaSonrisa from './assets/killua-sonrisa.jpg';
import lucyLuna from './assets/lucy-luna.jpg';
import luffyCielo from './assets/luffy-cielo.jpg';
import luffySonrisa from './assets/luffy-sonrisa.jpg';
import thorfinnPrado from './assets/thorfinn-prado.jpg';

// Fotos que rotan en la cabecera (una distinta cada vez que entras)
export const FOTOS_CABECERA = [
  { src: lucyLuna, encuadre: 'center 40%' },
  { src: espacioDavidLucy, encuadre: 'center 78%' },
  { src: luffyCielo, encuadre: 'center 35%' },
  { src: thorfinnPrado, encuadre: 'center 60%' },
  { src: gonKillua, encuadre: 'center 55%' },
  { src: killuaNoche, encuadre: 'center 30%' },
];

// Foto y texto para cada lista vacía
export const VACIOS = {
  viendo: { src: luffySonrisa, encuadre: 'center 40%', texto: 'No estás viendo nada ahora mismo. ¿Empezamos algo?' },
  aldia: { src: killuaSonrisa, encuadre: 'center 35%', texto: 'Ninguna serie al día. Cuando alcances lo emitido, aparecerá aquí.' },
  pendiente: { src: gonKillua, encuadre: 'center 55%', texto: 'Nada pendiente. Busca un anime y apúntalo para luego.' },
  terminado: { src: thorfinnPrado, encuadre: 'center 60%', texto: 'Aún no has terminado ninguna serie.' },
  abandonado: { src: killuaNoche, encuadre: 'center 30%', texto: 'Nada abandonado. Bien.' },
  busqueda: { src: espacioDavidLucy, encuadre: 'center 78%', texto: 'Escribe el nombre de un anime para buscarlo en AniList.' },
};
