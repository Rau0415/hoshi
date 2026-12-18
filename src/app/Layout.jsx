// Estructura común: contenido de la pantalla + tab bar inferior
import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import TabBar from './TabBar.jsx';
import AvisoPenalizacion from '../modules/sistema/components/AvisoPenalizacion.jsx';
import styles from './Layout.module.css';

export default function Layout() {
  const location = useLocation();
  // El primer segmento de la ruta indica el apartado (p. ej. "gym")
  const modulo = location.pathname.split('/')[1] || '';

  return (
    // data-module cambia la variable --accent al color del apartado
    <div className={styles.layout} data-module={modulo}>
      {/* La key hace que la animación de entrada se repita al cambiar de pantalla */}
      <main key={location.pathname} className={styles.content}>
        {/* Mientras se descarga un apartado (solo la primera vez) no se muestra nada */}
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      <TabBar />
      {/* Ventana de penalización del Sistema: sale al abrir la app, en cualquier apartado */}
      <AvisoPenalizacion />
    </div>
  );
}
