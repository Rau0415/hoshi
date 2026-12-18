// Entrada del apartado Anime: rutas internas (bajo /anime) y tareas al abrirlo
import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ListaPage from './pages/ListaPage.jsx';
import FichaPage from './pages/FichaPage.jsx';
import BuscarPage from './pages/BuscarPage.jsx';
import { cargarListaInicial, cargarListaPendientes, descargarPortadas, refrescar } from './data.js';
import anime from './anime.module.css';

export default function AnimePage() {
  // Al abrir el apartado: listas del usuario (solo la primera vez), actualizar
  // emisiones desde AniList (como mucho cada 6 h) y bajar portadas que falten.
  // Todo en segundo plano: si no hay conexión, simplemente no hace nada.
  useEffect(() => {
    (async () => {
      await cargarListaInicial();
      await cargarListaPendientes(); // los que el usuario quiere ver (una sola vez)
      try {
        await refrescar();
      } catch {
        // sin conexión o AniList caído: se reintentará la próxima vez
      }
      descargarPortadas();
    })();
  }, []);

  return (
    // Contenedor con el cielo nocturno de todo el apartado
    <div className={anime.anime}>
      <Routes>
        <Route index element={<ListaPage />} />
        <Route path="serie/:id" element={<FichaPage />} />
        <Route path="buscar" element={<BuscarPage />} />
        <Route path="*" element={<Navigate to="/anime" replace />} />
      </Routes>
    </div>
  );
}
