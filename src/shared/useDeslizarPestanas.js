// Deslizar el dedo a izquierda o derecha para pasar a la pestaña siguiente o anterior
// (Economía, Música, Anime, Links, Progreso del Gym). Se escucha en toda la pantalla
// mientras el componente está montado.
import { useEffect, useRef } from 'react';

// Franja de los bordes de la pantalla: ahí empieza el gesto del iPhone para volver atrás,
// así que un toque que empieza en ella no cambia de pestaña
const BORDE = 32;

/** ¿El toque empezó en algo que ya se mueve en horizontal (o donde se escribe)? */
function zonaPropia(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.matches?.('input, textarea, select, [data-sin-deslizar]')) return true;
    const estilo = getComputedStyle(n);
    if (/(auto|scroll)/.test(estilo.overflowX) && n.scrollWidth > n.clientWidth) return true;
  }
  return false;
}

/**
 * - `ids`: las pestañas, en el orden en que se ven.
 * - `actual`: la pestaña activa.
 * - `ir(id)`: cambia a otra pestaña.
 */
export default function useDeslizarPestanas(ids, actual, ir) {
  // Lo último de cada render, para no volver a poner los escuchadores en cada cambio
  const datos = useRef({ ids, actual, ir });
  datos.current = { ids, actual, ir };

  useEffect(() => {
    let inicio = null;
    const alTocar = (e) => {
      const x = e.touches[0]?.clientX ?? 0;
      // (con una ventana abierta, el gesto no es para las pestañas de detrás)
      if (document.querySelector('[role="dialog"], [role="alertdialog"]') || e.touches.length !== 1 || x < BORDE || x > window.innerWidth - BORDE || zonaPropia(e.target)) {
        inicio = null;
        return;
      }
      inicio = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const alSoltar = (e) => {
      if (!inicio) return;
      const dx = e.changedTouches[0].clientX - inicio.x;
      const dy = e.changedTouches[0].clientY - inicio.y;
      inicio = null;
      // Solo un gesto claramente horizontal (si no, es scroll de la página)
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const { ids: lista, actual: ahora, ir: cambiar } = datos.current;
      const i = lista.indexOf(ahora);
      const j = i + (dx < 0 ? 1 : -1); // hacia la izquierda: la siguiente
      if (i !== -1 && j >= 0 && j < lista.length) cambiar(lista[j]);
    };
    document.addEventListener('touchstart', alTocar, { passive: true });
    document.addEventListener('touchend', alSoltar, { passive: true });
    return () => {
      document.removeEventListener('touchstart', alTocar);
      document.removeEventListener('touchend', alSoltar);
    };
  }, []);
}
