// Rutas de la app
// Usamos HashRouter: las rutas van detrás de "#" (p. ej. /#/gym), así GitHub Pages
// siempre sirve index.html y no da error 404 al recargar.
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './Layout.jsx';
import GymPage from '../modules/gym/GymPage.jsx';
import AnimePage from '../modules/anime/AnimePage.jsx';
import SistemaPage from '../modules/sistema/SistemaPage.jsx';
import LinksPage from '../modules/links/LinksPage.jsx';
import MusicaPage from '../modules/musica/MusicaPage.jsx';
import AjustesPage from '../modules/ajustes/AjustesPage.jsx';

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
