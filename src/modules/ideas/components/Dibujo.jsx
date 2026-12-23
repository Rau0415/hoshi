// El dibujo de una carpeta: la foto que subió el usuario o una de las ilustraciones
import { useObjectUrl } from '../../../shared/useObjectUrl.js';
import { IMAGENES } from '../dibujos.js';

export default function Dibujo({ dibujo, foto, className }) {
  const url = useObjectUrl(foto);
  // Mientras se prepara la foto no se enseña otra cosa (parpadearía)
  if (foto && !url) return <span className={className} />;
  const { src, encuadre } = foto ? { src: url, encuadre: '50% 35%' } : (IMAGENES[dibujo] ?? IMAGENES.vertedero);
  return <img className={className} src={src} style={{ objectPosition: encuadre }} alt="" draggable="false" />;
}
