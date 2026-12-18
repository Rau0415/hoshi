// Entrada del apartado Economía (Tensei Slime): rutas internas (bajo /economia)
import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { cargarSuscripcionesIniciales } from './data.js';
import EconomiaHeader from './components/EconomiaHeader.jsx';
import GastosPage from './pages/GastosPage.jsx';
import SuscripcionesPage from './pages/SuscripcionesPage.jsx';
import economia from './economia.module.css';
import useDeslizarPestanas from '../../shared/useDeslizarPestanas.js';

export default function EconomiaPage() {
  // La primera vez, carga las suscripciones del usuario
  useEffect(() => {
    cargarSuscripcionesIniciales();
  }, []);

  // Deslizar a los lados pasa de Gastos a Suscripciones y al revés
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const actual = pathname.startsWith('/economia/suscripciones') ? 'suscripciones' : 'gastos';
  useDeslizarPestanas(['gastos', 'suscripciones'], actual, (id) =>
    navigate(id === 'gastos' ? '/economia' : '/economia/suscripciones', { replace: true }));

  return (
    // Contenedor con el fondo de Tempest en todo el apartado
    <div className={economia.economia}>
      {/* La cabecera con las pestañas es común: al cambiar de pestaña no se vuelve a pintar */}
      <EconomiaHeader />
      <Routes>
        <Route index element={<GastosPage />} />
        <Route path="suscripciones" element={<SuscripcionesPage />} />
        <Route path="*" element={<Navigate to="/economia" replace />} />
      </Routes>
    </div>
  );
}
