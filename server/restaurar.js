// Restaura una copia del servidor: npm run server:restaurar -- hoshi-2026-12-22-103000.sqlite
// (con el servidor cerrado). Sin nombre, enseña las copias que hay.
//
// Cambia la "época" de la base de datos: al notarlo, cada dispositivo vuelve a subir lo que tiene,
// así que no se pierde lo apuntado después de esa copia. Sirve para recuperarse de un fallo del PC;
// para volver atrás en el tiempo hay que importar una copia JSON desde Ajustes.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ARCHIVO_BD, CARPETA_COPIAS, PUERTO } from './config.js';

const nombre = process.argv[2];
const origen = nombre && path.join(CARPETA_COPIAS, path.basename(nombre));
if (!origen || !fs.existsSync(origen)) {
  const hay = fs.existsSync(CARPETA_COPIAS) ? fs.readdirSync(CARPETA_COPIAS).filter((n) => n.endsWith('.sqlite')) : [];
  console.log(`Elige una copia:\n${hay.map((n) => `  ${n}`).join('\n') || '  (no hay ninguna)'}`);
  process.exit(1);
}
if (await fetch(`http://127.0.0.1:${PUERTO}/api/v1/health`).then(() => true, () => false)) {
  console.error('Cierra Hoshi Server antes de restaurar una copia.');
  process.exit(1);
}

const copia = new DatabaseSync(origen, { readOnly: true });
const estado = copia.prepare('PRAGMA integrity_check').get().integrity_check;
copia.close();
if (estado !== 'ok') {
  console.error('Esa copia está dañada; no se ha cambiado nada.');
  process.exit(1);
}

// Lo que había no se borra: se aparta con otro nombre
const sello = Date.now();
for (const fin of ['', '-wal', '-shm']) {
  if (fs.existsSync(ARCHIVO_BD + fin)) fs.renameSync(ARCHIVO_BD + fin, `${ARCHIVO_BD}.antes-${sello}${fin}`);
}
fs.mkdirSync(path.dirname(ARCHIVO_BD), { recursive: true });
fs.copyFileSync(origen, ARCHIVO_BD);
const bd = new DatabaseSync(ARCHIVO_BD);
bd.prepare("UPDATE meta SET valor = ? WHERE clave = 'epoca'").run(randomUUID());
bd.close();
console.log(`Copia restaurada: ${path.basename(origen)}\nLa base anterior se ha guardado como ${path.basename(ARCHIVO_BD)}.antes-${sello}`);
