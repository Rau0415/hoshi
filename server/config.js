// Configuración de Hoshi Server. Todo tiene un valor por defecto; se puede cambiar en server/.env
import path from 'node:path';

const aqui = import.meta.dirname;

// Versión del "idioma" que hablan la app y el servidor. Si cambia de forma incompatible,
// se sube aquí y en src/sync/config.js: así ninguno interpreta datos que no entiende.
export const PROTOCOLO = 1;

export const PUERTO = Number(process.env.PUERTO) || 3001;
export const ORIGENES = (process.env.ORIGENES || 'https://rau0415.github.io,http://localhost:5173,http://localhost:4173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
export const CARPETA_DATOS = process.env.CARPETA_DATOS || path.join(aqui, 'data');
export const CARPETA_COPIAS = process.env.CARPETA_COPIAS || path.join(aqui, 'backups');
export const ARCHIVO_BD = path.join(CARPETA_DATOS, 'hoshi.sqlite');

// Tablas de Hoshi que se sincronizan (cualquier otra se rechaza)
export const TABLAS = [
  'settings', 'workouts', 'marcas', 'animes', 'misiones', 'cumplidas', 'retos',
  'links', 'canciones', 'gastos', 'suscripciones', 'fechas', 'carpetas', 'ideas',
];

export const MAX_PETICION = '25mb'; // tamaño máximo de una petición
export const MAX_LOTE = 500; // registros por petición
