// Punto de entrada de la app
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Fuentes auto-alojadas (se incluyen en el build y funcionan sin conexión)
import '@fontsource/bebas-neue/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';

import './styles/global.css';
import App from './app/App.jsx';
import { requestPersistentStorage } from './shared/storage.js';
import { iniciarSync } from './sync/engine.js';

// Pide a iOS que no borre los datos de la app
requestPersistentStorage();
// Sincroniza con Hoshi Server si este dispositivo está vinculado
iniciarSync();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
