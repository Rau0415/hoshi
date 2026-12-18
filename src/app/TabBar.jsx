// Barra de navegación inferior, tipo app nativa
import { NavLink } from 'react-router-dom';
import styles from './TabBar.module.css';

// Icono de mancuerna (SVG propio, hereda el color con currentColor)
function IconoGym() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </svg>
  );
}

// Icono de pantalla con un botón de reproducir y una estrella, para Anime
function IconoAnime() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="13" rx="2.5" />
      <path d="M10 9l4.5 2.5L10 14z" />
      <path d="M8 21h8" />
      <path d="M18.5 1.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
    </svg>
  );
}

// Icono de la ventana del Sistema: un rombo con una exclamación
function IconoSistema() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12z" />
      <path d="M12 7.5v5.5" />
      <path d="M12 16.3v.2" />
    </svg>
  );
}

// Icono de carta (Greed Island) para Links
function IconoLinks() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="2.5" width="14" height="19" rx="2" />
      <path d="M8 6h8M8 15h8M8 18h5" />
      <path d="M9.5 9.5l2.5-1.5 2.5 1.5v2.5l-2.5 1-2.5-1z" />
    </svg>
  );
}

// Icono de vinilo para Música
function IconoMusica() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 5.5a6.5 6.5 0 0 0-6.5 6.5M18.5 12a6.5 6.5 0 0 1-6.5 6.5" />
    </svg>
  );
}

// Icono de engranaje para Ajustes
function IconoAjustes() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

// Lista de apartados: para añadir uno nuevo, se añade aquí y en App.jsx.
// Ajustes va siempre el último.
const TABS = [
  { to: '/gym', label: 'Gym', Icono: IconoGym, modulo: 'gym' },
  { to: '/anime', label: 'Anime', Icono: IconoAnime, modulo: 'anime' },
  { to: '/sistema', label: 'Sistema', Icono: IconoSistema, modulo: 'sistema' },
  { to: '/links', label: 'Links', Icono: IconoLinks, modulo: 'links' },
  { to: '/musica', label: 'Música', Icono: IconoMusica, modulo: 'musica' },
  { to: '/ajustes', label: 'Ajustes', Icono: IconoAjustes, modulo: 'ajustes' },
];

export default function TabBar() {
  return (
    <nav className={styles.tabbar} aria-label="Apartados">
      {TABS.map(({ to, label, Icono, modulo }) => (
        <NavLink
          key={to}
          to={to}
          data-module={modulo}
          className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}
        >
          <Icono />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
