// Entrada del apartado Ideas: rutas internas (bajo /ideas)
import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { cargarCarpetaInicial } from './data.js';
import CarpetasPage from './pages/CarpetasPage.jsx';
import CarpetaPage from './pages/CarpetaPage.jsx';
import IdeaPage from './pages/IdeaPage.jsx';
import ideas from './ideas.module.css';

export default function IdeasPage() {
  useEffect(() => {
    cargarCarpetaInicial();
  }, []);

  return (
    <div className={ideas.ideas}>
      <Routes>
        <Route index element={<CarpetasPage />} />
        <Route path="carpeta/:id" element={<CarpetaPage />} />
        <Route path="idea/:id" element={<IdeaPage />} />
        <Route path="*" element={<Navigate to="/ideas" replace />} />
      </Routes>
    </div>
  );
}
