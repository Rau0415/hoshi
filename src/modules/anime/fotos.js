// Foto de ambiente del apartado Anime (elegida por el usuario): Lucy en la luna.
// "encuadre" = qué parte de la foto se ve cuando se recorta (object-position).
import lucyLuna from './assets/lucy-luna.jpg';

// Foto de la cabecera
export const FOTO_CABECERA = { src: lucyLuna, encuadre: 'center 40%' };

// Foto y texto para cada lista vacía (la misma foto, con distintos encuadres)
export const VACIOS = {
  viendo: { src: lucyLuna, encuadre: '70% 45%', texto: 'No estás viendo nada ahora mismo. ¿Empezamos algo?' },
  aldia: { src: lucyLuna, encuadre: '15% 40%', texto: 'Ninguna serie al día. Cuando alcances lo emitido, aparecerá aquí.' },
  pendiente: { src: lucyLuna, encuadre: 'center 40%', texto: 'Nada pendiente. Busca un anime y apúntalo para luego.' },
  terminado: { src: lucyLuna, encuadre: '15% 40%', texto: 'Aún no has terminado ninguna serie.' },
  abandonado: { src: lucyLuna, encuadre: 'center 85%', texto: 'Nada abandonado. Bien.' },
  busqueda: { src: lucyLuna, encuadre: 'center 40%', texto: 'Escribe el nombre de un anime para buscarlo en AniList.' },
};
