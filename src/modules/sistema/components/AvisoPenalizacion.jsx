// Ventana roja de "Penalización": sale al abrir la app (en cualquier apartado)
// si algún día anterior no se completaron todas las misiones diarias.
// Se monta en el Layout para que aparezca nada más abrir Hoshi.
import { useCallback, useEffect, useState } from 'react';
import { aceptarPenalizacion, diasFallados } from '../data.js';
import { esperarSync } from '../../../sync/engine.js';
import { useSync } from '../../../sync/useSync.js';
import estatua from '../assets/estatua.jpg';
import AvisoResumen from './AvisoResumen.jsx';
import VentanaSistema from './VentanaSistema.jsx';
import sistema from '../sistema.module.css';
import styles from './Avisos.module.css';

export default function AvisoPenalizacion() {
  const [fallados, setFallados] = useState(null); // null: todavía no se ha mirado

  const comprobar = useCallback(() => {
    // Primero se sincroniza: quizá las misiones se marcaron en otro dispositivo
    esperarSync().then(diasFallados).then(setFallados).catch(() => {});
  }, []);

  useEffect(() => {
    comprobar();
    // Al volver a la app (p. ej. al día siguiente sin cerrarla), se comprueba otra vez
    const alVolver = () => document.visibilityState === 'visible' && comprobar();
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [comprobar]);

  // Y si llegan cambios con la ventana abierta, se vuelve a mirar
  const ultimaSync = useSync()?.ultimaSync;
  useEffect(() => {
    if (ultimaSync) comprobar();
  }, [ultimaSync, comprobar]);

  if (!fallados) return null;
  // Sin penalización (o ya cerrada), puede salir el resumen semanal
  if (!fallados.length) return <AvisoResumen />;

  const cerrar = async () => {
    await aceptarPenalizacion();
    setFallados([]);
  };

  return (
    <VentanaSistema tono="rojo" imagen={estatua} encuadre="50% 40%" rotulo="Penalización" onCerrar={cerrar}>
      <p className={styles.mensaje}>[No has completado la misión diaria.]</p>
      <p className={`${sistema.brillo} ${styles.grande}`}>
        {fallados.length === 1 ? '1 día fallado' : `${fallados.length} días fallados`}
      </p>
      <p className={styles.mensaje}>
        La racha de días completos se ha perdido. Completa las misiones de hoy para empezar una nueva.
      </p>
    </VentanaSistema>
  );
}
