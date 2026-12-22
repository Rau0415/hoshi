// Muestra un código nuevo para vincular un dispositivo: npm run server:codigo
import { crearCodigo } from './auth.js';
import { migrar } from './database.js';
import { crearCopia } from './servicios/backup.js';

migrar(crearCopia);
const { codigo, minutos } = crearCodigo();
console.log(`\nCódigo para vincular un dispositivo: ${codigo}\nVale ${minutos} minutos y para un solo dispositivo.\n`);
