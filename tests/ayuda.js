// Utilidades comunes de las pruebas
import { mock } from 'node:test';
import { db } from '../src/db/db.js';

/** Fija la fecha y la hora que ve la app. */
export function fijarHoy(texto) {
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: new Date(texto) });
}

export const vaciar = () => Promise.all(db.tables.map((t) => t.clear()));

/** Crea una misión con los campos que hagan falta y devuelve su id. */
export const mision = (campos) =>
  db.misiones.add({ nombre: 'Prueba', objetivo: '', desde: '2026-12-01', borradaEn: null, createdAt: Date.now(), ...campos });

export const cumplir = (misionId, ...fechas) =>
  db.cumplidas.bulkAdd(fechas.map((fecha) => ({ misionId, fecha, createdAt: Date.now() })));
