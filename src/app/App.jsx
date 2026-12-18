// Rutas de la app
// Usamos HashRouter: las rutas van detrás de "#" (p. ej. /#/gym), así GitHub Pages
// siempre sirve index.html y no da error 404 al recargar.
import { lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './Layout.jsx';

// Cada apartado se carga solo cuando se abre (carga diferida): así la app arranca
// descargando únicamente lo que necesita. Sin conexión funciona igual, porque el
// service worker guarda todos los trozos al instalar la app.
const GymPage = lazy(() => import('../modules/gym/GymPage.jsx'));
const AnimePage = lazy(() => import('../modules/anime/AnimePage.jsx'));
const SistemaPage = lazy(() => import('../modules/sistema/SistemaPage.jsx'));
const LinksPage = lazy(() => import('../modules/links/LinksPage.jsx'));
const MusicaPage = lazy(() => import('../modules/musica/MusicaPage.jsx'));
const AjustesPage = lazy(() => import('../modules/ajustes/AjustesPage.jsx'));

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/gym/*" element={<GymPage />} />
          <Route path="/anime/*" element={<AnimePage />} />
          <Route path="/sistema/*" element={<SistemaPage />} />
          <Route path="/links/*" element={<LinksPage />} />
          <Route path="/musica/*" element={<MusicaPage />} />
          <Route path="/ajustes" element={<AjustesPage />} />
          {/* Cualquier otra ruta lleva a Gym (el primer apartado) */}
          <Route path="*" element={<Navigate to="/gym" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
