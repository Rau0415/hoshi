// Entrada del apartado Links: rutas internas (bajo /links)
import { Routes, Route, Navigate } from 'react-router-dom';
import ListaPage from './pages/ListaPage.jsx';
import CartaPage from './pages/CartaPage.jsx';
import LibroPage from './pages/LibroPage.jsx';
import links from './links.module.css';

export default function LinksPage() {
  return (
    // Contenedor con el fondo de la isla en todo el apartado
    <div className={links.links}>
      <Routes>
        <Route index element={<ListaPage />} />
        <Route path="carta/:id" element={<CartaPage />} />
        <Route path="libro" element={<LibroPage />} />
        <Route path="*" element={<Navigate to="/links" replace />} />
      </Routes>
    </div>
  );
}
