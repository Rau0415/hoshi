// Rutas de la app
// Usamos HashRouter: las rutas van detrás de "#" (p. ej. /#/gym), así GitHub Pages
// siempre sirve index.html y no da error 404 al recargar.
import { lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './Layout.jsx';

// Cada apartado se carga solo cuando se abre (carga diferida): así la app arranca
// descargando únicamente lo que necesita. Sin conexión funciona igual, porque el
// service worker guarda todos los trozos al instalar la app.
const InicioPage = lazy(() => import('../modules/inicio/InicioPage.jsx'));
const GymPage = lazy(() => import('../modules/gym/GymPage.jsx'));
const AnimePage = lazy(() => import('../modules/anime/AnimePage.jsx'));
const SistemaPage = lazy(() => import('../modules/sistema/SistemaPage.jsx'));
const LinksPage = lazy(() => import('../modules/links/LinksPage.jsx'));
const MusicaPage = lazy(() => import('../modules/musica/MusicaPage.jsx'));
const EconomiaPage = lazy(() => import('../modules/economia/EconomiaPage.jsx'));
const CalendarioPage = lazy(() => import('../modules/calendario/CalendarioPage.jsx'));
const IdeasPage = lazy(() => import('../modules/ideas/IdeasPage.jsx'));
const AjustesPage = lazy(() => import('../modules/ajustes/AjustesPage.jsx'));

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<InicioPage />} />
          <Route path="/gym/*" element={<GymPage />} />
          <Route path="/anime/*" element={<AnimePage />} />
          <Route path="/sistema/*" element={<SistemaPage />} />
          <Route path="/links/*" element={<LinksPage />} />
          <Route path="/musica/*" element={<MusicaPage />} />
          <Route path="/economia/*" element={<EconomiaPage />} />
          <Route path="/calendario/*" element={<CalendarioPage />} />
          <Route path="/ideas/*" element={<IdeasPage />} />
          <Route path="/ajustes" element={<AjustesPage />} />
          {/* Cualquier otra ruta lleva a Inicio */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
