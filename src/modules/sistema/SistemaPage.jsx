// Entrada del apartado Sistema: rutas internas (bajo /sistema)
import { Routes, Route, Navigate } from 'react-router-dom';
import EstadoPage from './pages/EstadoPage.jsx';
import MisionesPage from './pages/MisionesPage.jsx';
import RetosPage from './pages/RetosPage.jsx';
import sistema from './sistema.module.css';

export default function SistemaPage() {
  return (
    // Contenedor con el fondo del Sistema en todo el apartado
    <div className={sistema.sistema}>
      <Routes>
        <Route index element={<EstadoPage />} />
        <Route path="misiones" element={<MisionesPage />} />
        <Route path="retos" element={<RetosPage />} />
        <Route path="*" element={<Navigate to="/sistema" replace />} />
      </Routes>
    </div>
  );
}
