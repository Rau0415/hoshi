// Copias de seguridad del servidor: una al día, conservando las 7 últimas diarias y 4 semanales.
import fs from 'node:fs';
import path from 'node:path';
import { bd } from '../database.js';
import { CARPETA_COPIAS } from '../config.js';

const DIARIAS = 7;
const SEMANALES = 4;

const dos = (n) => String(n).padStart(2, '0');
const PATRON = /^hoshi-(\d{4})-(\d{2})-(\d{2})-\d{6}(-\d+)?\.sqlite$/;

/** Copias que hay, de la más nueva a la más antigua. */
export function listarCopias() {
  if (!fs.existsSync(CARPETA_COPIAS)) return [];
  return fs.readdirSync(CARPETA_COPIAS).filter((n) => PATRON.test(n)).sort().reverse();
}

export function ultimaCopia() {
  const [n] = listarCopias();
  return n ? fs.statSync(path.join(CARPETA_COPIAS, n)).mtimeMs : null;
}

/** Hace una copia. VACUUM INTO saca una foto coherente aunque se esté escribiendo a la vez. */
export function crearCopia() {
  fs.mkdirSync(CARPETA_COPIAS, { recursive: true });
  const d = new Date();
  const base = `hoshi-${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}`;
  let archivo = path.join(CARPETA_COPIAS, `${base}.sqlite`);
  for (let i = 2; fs.existsSync(archivo); i++) archivo = path.join(CARPETA_COPIAS, `${base}-${i}.sqlite`);
  bd.prepare('VACUUM INTO ?').run(archivo);
  limpiar();
  return archivo;
}

// Número de semana corrido (basta con que cambie cada lunes)
const semanaDe = (y, m, d) => Math.floor((Date.UTC(y, m - 1, d) / 86_400_000 + 3) / 7);

/** Borra lo que sobra: se quedan la última de cada uno de 7 días y la última de cada una de 4 semanas. */
function limpiar() {
  const dias = new Set();
  const semanas = new Set();
  for (const n of listarCopias()) {
    const [, y, m, d] = PATRON.exec(n);
    const dia = `${y}-${m}-${d}`;
    const semana = semanaDe(+y, +m, +d);
    const quedaDia = !dias.has(dia) && dias.size < DIARIAS;
    const quedaSemana = !semanas.has(semana) && semanas.size < SEMANALES;
    dias.add(dia);
    semanas.add(semana);
    if (!quedaDia && !quedaSemana) fs.rmSync(path.join(CARPETA_COPIAS, n));
  }
}

/** Hace la copia del día si todavía no hay ninguna de hoy. */
export function copiaDiaria() {
  const ultima = ultimaCopia();
  if (ultima && new Date(ultima).toDateString() === new Date().toDateString()) return;
  crearCopia();
}
