// Estructura común: contenido de la pantalla + botón ☆ para volver a Inicio
// (desde la Fase 9 no hay barra inferior: se navega desde Inicio)
import { lazy, Suspense, useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BotonInicio from '../shared/BotonInicio.jsx';
import AvisoPenalizacion from '../modules/sistema/components/AvisoPenalizacion.jsx';
import AvisoSync from './AvisoSync.jsx';
import usePC from '../shared/usePC.js';
import styles from './Layout.module.css';

// Solo se descarga en el PC
const MenuLateral = lazy(() => import('./MenuLateral.jsx'));

export default function Layout() {
  const location = useLocation();
  const pc = usePC();
  // El primer segmento de la ruta indica el apartado (p. ej. "gym")
  const modulo = location.pathname.split('/')[1] || '';

  // Al entrar en un apartado se empieza arriba (Inicio recupera él solo su altura)
  useLayoutEffect(() => {
    if (modulo) window.scrollTo(0, 0);
  }, [modulo]);

  return (
    // data-module cambia la variable --accent al color del apartado
    <div className={styles.layout} data-module={modulo}>
      {/* La key hace que la animación de entrada se repita al cambiar de pantalla */}
      {/* (Gastos y Suscripciones de Economía cuentan como una sola pantalla: así la cabecera no se recarga) */}
      <main key={location.pathname.replace(/^\/economia\/suscripciones$/, '/economia')} className={styles.content}>
        {/* Mientras se descarga un apartado (solo la primera vez) no se muestra nada */}
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      {/* En el PC, el menú lateral; en el iPhone, la estrella para volver (no en Inicio) */}
      {pc ? <Suspense fallback={null}><MenuLateral /></Suspense> : modulo && <BotonInicio />}
      {/* Ventana de penalización del Sistema: sale al abrir la app, en cualquier apartado */}
      <AvisoPenalizacion />
      {/* "Sincronizado", cuando Hoshi Server termina bien */}
      <AvisoSync />
    </div>
  );
}
