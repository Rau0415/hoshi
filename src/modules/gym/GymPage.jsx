// Entrada del apartado Gym: define sus propias rutas internas (bajo /gym)
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import CalendarPage from './pages/CalendarPage.jsx';
import WorkoutPage from './pages/WorkoutPage.jsx';
import MarcaPage from './pages/MarcaPage.jsx';
import gym from './gym.module.css';

// Progreso se carga solo al abrirlo: la librería de gráficas (Recharts) pesa bastante
// y así no retrasa el arranque de la app.
const ProgressPage = lazy(() => import('./pages/ProgressPage.jsx'));

export default function GymPage() {
  return (
    // Contenedor con el fondo de trama de todo el apartado
    <div className={gym.gym}>
      <Suspense fallback={null}>
        <Routes>
          <Route index element={<CalendarPage />} />
          <Route path="dia/:fecha" element={<WorkoutPage />} />
          <Route path="progreso" element={<ProgressPage />} />
          <Route path="marca/:id" element={<MarcaPage />} />
          <Route path="*" element={<Navigate to="/gym" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}
