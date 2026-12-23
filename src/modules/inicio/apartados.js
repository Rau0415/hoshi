// Los apartados de Hoshi, para el mosaico de Inicio y el menú lateral del PC
import gym from '../gym/assets/cabecera.jpg';
import anime from '../anime/assets/lucy-luna.jpg';
import sistema from '../sistema/assets/jinwoo-dagas.jpg';
import links from '../links/assets/gon-pescando.jpg';
import musica from '../musica/assets/reze-lluvia.jpg';
import economia from '../economia/assets/rimuru-perfil.jpg';
import calendario from '../calendario/assets/frieren-bosque.jpg';
import ideas from '../ideas/assets/riyo-tijeras.jpg';
import ajustes from '../ajustes/assets/senku-pizarra.jpg';

// Para añadir un apartado: se añade aquí (y su ruta en App.jsx).
// El orden es el de prioridad del usuario; si mueve las tarjetas, manda el que guarde.
// encuadre = qué parte de la foto se ve en la tarjeta; ancha = ocupa las dos columnas
// de serie (el usuario lo puede cambiar en el modo editar).
export const APARTADOS = [
  { id: 'sistema', nombre: 'Sistema', foto: sistema, encuadre: '50% 30%', ancha: true },
  { id: 'gym', nombre: 'Gym', foto: gym, encuadre: '50% 45%' },
  { id: 'anime', nombre: 'Anime', foto: anime, encuadre: '70% 40%' },
  { id: 'ideas', nombre: 'Ideas', foto: ideas, encuadre: '50% 40%' },
  { id: 'economia', nombre: 'Economía', foto: economia, encuadre: '40% 40%' },
  { id: 'calendario', nombre: 'Calendario', foto: calendario, encuadre: '50% 40%' },
  { id: 'links', nombre: 'Links', foto: links, encuadre: '50% 40%' },
  { id: 'musica', nombre: 'Música', foto: musica, encuadre: '50% 25%' },
  { id: 'ajustes', nombre: 'Ajustes', foto: ajustes, encuadre: '30% 75%', ancha: true },
];

/** Ordena los apartados según el orden guardado (los nuevos, al final). */
export function ordenar(orden) {
  const pos = new Map(orden.map((id, i) => [id, i]));
  return [...APARTADOS].sort((a, b) => (pos.get(a.id) ?? 99) - (pos.get(b.id) ?? 99));
}
