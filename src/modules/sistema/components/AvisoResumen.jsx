// Decide cuándo sale solo el resumen semanal: el domingo desde las 18:00 o, si ese día
// no se abre Hoshi, la próxima vez. Una sola vez por semana (en todos los dispositivos).
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { getHours, isSunday, subWeeks } from 'date-fns';
import { claveHoy, guardarResumenVisto, cargarResumenVisto, semanaDe } from '../data.js';
import { esperarSync } from '../../../sync/engine.js';

// La ventana y sus cálculos solo se descargan cuando hacen falta
const ResumenSemanal = lazy(() => import('./ResumenSemanal.jsx'));
const HORA_DOMINGO = 18;

/** Lunes de la última semana que ya se puede resumir. */
function semanaPorResumir() {
  const ahora = new Date();
  const { lunes } = semanaDe(claveHoy());
  if (isSunday(ahora) && getHours(ahora) >= HORA_DOMINGO) return lunes;
  return semanaDe(claveHoy(subWeeks(ahora, 1))).lunes;
}

async function buscarPendiente() {
  await esperarSync();
  const lunes = semanaPorResumir();
  if ((await cargarResumenVisto()) >= lunes) return null;
  const { cargarResumenSemana, haySemana } = await import('../resumen.js');
  return haySemana((await cargarResumenSemana(lunes)).actual) ? lunes : null;
}

export default function AvisoResumen() {
  const [lunes, setLunes] = useState(null);

  const comprobar = useCallback(() => {
    buscarPendiente()
      .then((pendiente) => {
        // Si hay otra ventana abierta (un logro, LEVEL UP…), se deja para la próxima vez
        if (pendiente && !document.querySelector('[role="dialog"], [role="alertdialog"]')) setLunes(pendiente);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    comprobar();
    const alVolver = () => document.visibilityState === 'visible' && comprobar();
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [comprobar]);

  if (!lunes) return null;

  const cerrar = async () => {
    await guardarResumenVisto(lunes);
    setLunes(null);
  };

  return (
    <Suspense fallback={null}>
      <ResumenSemanal inicial={lunes} onCerrar={cerrar} />
    </Suspense>
  );
}
