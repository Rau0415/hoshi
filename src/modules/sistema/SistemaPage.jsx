// Entrada del apartado Sistema: rutas internas (bajo /sistema)
import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { crearMisionesBase } from './data.js';
import EstadoPage from './pages/EstadoPage.jsx';
import MisionesPage from './pages/MisionesPage.jsx';
import RetosPage from './pages/RetosPage.jsx';
import LogrosPage from './pages/LogrosPage.jsx';
import sistema from './sistema.module.css';

export default function SistemaPage() {
  // Misiones de agua y sueño: se crean solas la primera vez
  useEffect(() => {
    crearMisionesBase();
  }, []);

  return (
    // Contenedor con el fondo del Sistema en todo el apartado
    <div className={sistema.sistema}>
      <Routes>
        <Route index element={<EstadoPage />} />
        <Route path="misiones" element={<MisionesPage />} />
        <Route path="retos" element={<RetosPage />} />
        <Route path="logros" element={<LogrosPage />} />
        <Route path="*" element={<Navigate to="/sistema" replace />} />
      </Routes>
    </div>
  );
}
