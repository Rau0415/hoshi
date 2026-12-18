// Botón "atrás": vuelve a la pantalla anterior de la app.
// Si se entró directamente (sin historial dentro de la app), va a la ruta indicada.
import { useLocation, useNavigate } from 'react-router-dom';
import ui from './ui.module.css';

export default function BackButton({ fallback = '/' }) {
  const navigate = useNavigate();
  const location = useLocation();

  const volver = () => {
    // 'default' significa que esta es la primera pantalla que se abrió
    if (location.key !== 'default') navigate(-1);
    else navigate(fallback, { replace: true });
  };

  return (
    <button className={`${ui.button} ${ui.ghost} ${ui.volver}`} onClick={volver} aria-label="Volver">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
  );
}
