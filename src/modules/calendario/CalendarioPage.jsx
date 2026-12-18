// Entrada del apartado Calendario (Frieren): una sola pantalla
import { Routes, Route, Navigate } from 'react-router-dom';
import MesPage from './pages/MesPage.jsx';
import calendario from './calendario.module.css';

export default function CalendarioPage() {
  return (
    // Contenedor con el fondo del apartado
    <div className={calendario.calendario}>
      <Routes>
        <Route index element={<MesPage />} />
        <Route path="*" element={<Navigate to="/calendario" replace />} />
      </Routes>
    </div>
  );
}
