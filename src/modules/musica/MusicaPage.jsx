// Entrada del apartado Música: rutas internas (bajo /musica)
import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { cargarPlaylistsIniciales } from './data.js';
import ListaPage from './pages/ListaPage.jsx';
import FichaPage from './pages/FichaPage.jsx';
import musica from './musica.module.css';

export default function MusicaPage() {
  // La primera vez que se abre el apartado se añaden las playlists del usuario
  useEffect(() => {
    cargarPlaylistsIniciales();
  }, []);

  return (
    // Contenedor con la noche de lluvia en todo el apartado
    <div className={musica.musica}>
      <Routes>
        <Route index element={<ListaPage />} />
        <Route path="ficha/:id" element={<FichaPage />} />
        <Route path="*" element={<Navigate to="/musica" replace />} />
      </Routes>
    </div>
  );
}
