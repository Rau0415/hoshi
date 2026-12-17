// Portada de un anime: usa la guardada en el dispositivo (Blob) y,
// si aún no se ha descargado, la de internet.
import { useObjectUrl } from '../../../shared/useObjectUrl.js';

export default function Portada({ anime, className }) {
  const local = useObjectUrl(anime.portada);
  const src = local ?? anime.portadaUrl;
  if (!src) return <div className={className} aria-hidden="true" />;
  return <img className={className} src={src} alt="" loading="lazy" />;
}
