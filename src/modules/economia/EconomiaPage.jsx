// Entrada del apartado Economía (Tensei Slime): rutas internas (bajo /economia)
import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { cargarSuscripcionesIniciales } from './data.js';
import GastosPage from './pages/GastosPage.jsx';
import SuscripcionesPage from './pages/SuscripcionesPage.jsx';
import economia from './economia.module.css';

export default function EconomiaPage() {
  // La primera vez, carga las suscripciones del usuario
  useEffect(() => {
    cargarSuscripcionesIniciales();
  }, []);

  return (
    // Contenedor con el fondo de Tempest en todo el apartado
    <div className={economia.economia}>
      <Routes>
        <Route index element={<GastosPage />} />
        <Route path="suscripciones" element={<SuscripcionesPage />} />
        <Route path="*" element={<Navigate to="/economia" replace />} />
      </Routes>
    </div>
  );
}
