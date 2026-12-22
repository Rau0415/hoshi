// ¿Se está viendo Hoshi en una pantalla de PC? El mismo corte que en los estilos
// (@media (min-width: 1000px)): por encima de un iPhone Plus tumbado, que mide 932 px.
import { useSyncExternalStore } from 'react';

const consulta = window.matchMedia('(min-width: 1000px)');
const escuchar = (avisar) => {
  consulta.addEventListener('change', avisar);
  return () => consulta.removeEventListener('change', avisar);
};

export default function usePC() {
  return useSyncExternalStore(escuchar, () => consulta.matches);
}
