// XP, niveles, rachas y penalización. Los números esperados salen de CLAUDE.md, sección 9.2.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import {
  aceptarPenalizacion, ajustarStats, alternarSemanal, borrarMision, cargarEstado, diasFallados,
  guardarCantidad, multiplicador, nivelDeXp, rangoDeNivel, subirStat,
} from '../src/modules/sistema/data.js';
import { cargarLogros } from '../src/modules/sistema/logros.js';
import { cumplir, fijarHoy, mision, vaciar } from './ayuda.js';

beforeEach(async () => {
  fijarHoy('2026-12-23T12:00:00'); // miércoles
  await vaciar();
});

test('niveles y rangos según la XP', () => {
  assert.deepEqual(nivelDeXp(0), { nivel: 1, xpNivel: 0, xpSiguiente: 100 });
  assert.equal(nivelDeXp(99).nivel, 1);
  assert.equal(nivelDeXp(100).nivel, 2);
  assert.equal(nivelDeXp(219).nivel, 2);
  assert.equal(nivelDeXp(220).nivel, 3);
  assert.deepEqual([1, 9, 10, 20, 35, 50, 75].map(rangoDeNivel), ['E', 'E', 'D', 'C', 'B', 'A', 'S']);
});

test('el multiplicador sube un 10 % por día, hasta el doble', () => {
  assert.deepEqual([1, 2, 11, 40].map(multiplicador), [1, 1.1, 2, 2]);
});

test('la racha multiplica la XP y sigue viva hoy hasta que acabe el día', async () => {
  const id = await mision({ desde: '2026-12-20' });
  await cumplir(id, '2026-12-20', '2026-12-21', '2026-12-22');
  let e = await cargarEstado();
  assert.equal(e.racha, 3);
  assert.equal(e.xpTotal, 30 + 33 + 36);
  await cumplir(id, '2026-12-23');
  e = await cargarEstado();
  assert.equal(e.racha, 4);
  assert.equal(e.xpTotal, 99 + 39);
});

test('un día sin completar rompe la racha y se avisa una sola vez', async () => {
  const id = await mision({ desde: '2026-12-20' });
  await cumplir(id, '2026-12-20', '2026-12-22');
  const e = await cargarEstado();
  assert.equal(e.racha, 1);
  assert.equal(e.xpTotal, 60);
  assert.deepEqual(await diasFallados(), ['2026-12-21']);
  await aceptarPenalizacion();
  assert.deepEqual(await diasFallados(), []);
});

test('borrar una misión conserva la XP ganada', async () => {
  const id = await mision({ desde: '2026-12-22' });
  await cumplir(id, '2026-12-22');
  await borrarMision(id);
  assert.equal((await cargarEstado()).xpTotal, 30);
});

test('dormir: con 6,5 h cuenta y con 8 h da XP extra', async () => {
  const id = await mision({ tipo: 'sueno', desde: '2026-12-23' });
  const xpCon = async (horas) => {
    await guardarCantidad(id, '2026-12-23', horas);
    return (await cargarEstado()).xpTotal;
  };
  assert.equal(await xpCon(6), 0);
  assert.equal(await xpCon(6.5), 30);
  assert.equal(await xpCon(8), 40);
});

test('una misión semanal se puede hacer cualquier día y se juzga el domingo', async () => {
  const id = await mision({ periodo: 'semana', desde: '2026-12-14' });
  assert.deepEqual(await diasFallados(), ['2026-12-20']);
  await cumplir(id, '2026-12-16');
  assert.deepEqual(await diasFallados(), []);
  // La de esta semana es otra: se marca hoy y volver a tocarla la desmarca
  await alternarSemanal(id, '2026-12-23');
  assert.equal(await db.cumplidas.count(), 2);
  await alternarSemanal(id, '2026-12-23');
  assert.equal(await db.cumplidas.count(), 1);
});

test('entrenos y retos dan XP, y desmarcarlos la quita', async () => {
  const entreno = await db.workouts.add({ date: '2026-12-22', type: 'push', notes: '', createdAt: 1 });
  await db.workouts.add({ date: '2026-12-21', type: null, notes: 'solo una nota', createdAt: 1 });
  await db.retos.add({ nombre: '10 dominadas', rango: 'c', completadoEn: Date.now(), createdAt: 1 });
  assert.deepEqual((await cargarEstado()).desglose, { misiones: 0, gym: 30, retos: 200 });
  await db.workouts.update(entreno, { type: null });
  assert.equal((await cargarEstado()).xpTotal, 200);
});

test('al bajar de nivel se retiran los últimos puntos repartidos', async () => {
  for (const id of ['fuerza', 'fuerza', 'agilidad', 'vitalidad']) await subirStat(id, 1);
  assert.deepEqual(await ajustarStats(2), { vitalidad: 1 }); // en el nivel 2 solo hay 3 puntos
  assert.deepEqual(await ajustarStats(2), {});
});

test('los logros se consiguen con los datos y se pierden al borrarlos', async () => {
  const id = await db.retos.add({ nombre: 'Uno', rango: 'e', completadoEn: Date.now(), createdAt: 1 });
  assert.deepEqual((await cargarLogros()).conseguidos, ['retos:1']);
  await db.retos.delete(id);
  assert.deepEqual((await cargarLogros()).conseguidos, []);
});
