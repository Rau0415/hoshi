// Gym, Economía, Anime y el resumen semanal, que junta los datos de todos.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import { calcularRacha, detectarLogros, mejorRacha } from '../src/modules/gym/data.js';
import { cargarEjercicios, guardarMarca, xpMarcas } from '../src/modules/gym/marcas.js';
import { cargarMes, cobrosDelMes, leerImporte, proximoCobro } from '../src/modules/economia/data.js';
import { cambiarEstado, cambiarProgreso, contarVistosHoy } from '../src/modules/anime/data.js';
import { cargarResumenSemana } from '../src/modules/sistema/resumen.js';
import { cumplir, fijarHoy, mision, vaciar } from './ayuda.js';

beforeEach(async () => {
  fijarHoy('2026-12-23T12:00:00'); // miércoles
  await vaciar();
});

// ---------- Gym ----------

test('racha de semanas con entreno, también al cambiar de año', () => {
  const dias = ['2026-12-24', '2026-12-28', '2027-01-08'];
  assert.equal(calcularRacha(dias, new Date('2027-01-10T12:00:00')), 3);
  // Esta semana aún no hay entreno: la racha sigue viva; una semana después, ya no
  assert.equal(calcularRacha(dias, new Date('2027-01-13T12:00:00')), 3);
  assert.equal(calcularRacha(dias, new Date('2027-01-20T12:00:00')), 0);
  assert.equal(mejorRacha([...dias, '2026-11-02']), 3);
});

test('logros del Gym: cuarto día de la semana y mejor racha', () => {
  assert.deepEqual(detectarLogros(['2026-12-21', '2026-12-22', '2026-12-23'], '2026-12-24'), ['Semana de 4 días']);
  assert.deepEqual(detectarLogros(['2026-12-16'], '2026-12-23'), ['Mejor racha: 2 semanas']);
});

test('el rango de un músculo sigue a la última marca, no al récord', async () => {
  await guardarMarca('press-banca', 50, '2026-12-01');
  assert.equal(await xpMarcas(), 200); // 50 % del objetivo: rango C
  const r = await guardarMarca('press-banca', 100, '2026-12-10');
  assert.deepEqual(r, { record: true, rangoAntes: 2, rangoDespues: 5 });
  assert.equal(await xpMarcas(), 25 + 500);
  await guardarMarca('press-banca', 60, '2026-12-20');
  assert.equal(await xpMarcas(), 25 + 200);
  assert.equal((await cargarEjercicios()).find((e) => e.id === 'press-banca').mejor, 100);
  assert.equal(await xpMarcas('2026-12-05'), 200); // la que había ese día
});

// ---------- Economía ----------

const mensual = { id: 1, nombre: 'Gym', importe: 34, periodo: 'mes', dia: 31, mes: 12, desde: '2026-12-31' };
const anual = { id: 2, nombre: 'Dominio', importe: 12, periodo: 'anio', dia: 5, mes: 3, desde: '2027-03-05' };

test('cobros de suscripciones: meses cortos, anuales y primer cobro', () => {
  const fechas = (mes, hasta) => cobrosDelMes([mensual, anual], mes, hasta).map((c) => c.fecha);
  assert.deepEqual(fechas('2026-11', '2026-11-30'), []); // todavía no se pagaba
  assert.deepEqual(fechas('2027-02', '2027-02-28'), ['2027-02-28']);
  assert.deepEqual(fechas('2027-03', '2027-03-31'), ['2027-03-31', '2027-03-05']);
  assert.deepEqual(fechas('2027-03', '2027-03-20'), ['2027-03-05']); // el otro aún no ha llegado
});

test('próximo cobro', () => {
  assert.equal(proximoCobro(mensual), '2026-12-31');
  assert.equal(proximoCobro(mensual, new Date('2027-02-10T12:00:00')), '2027-02-28');
  assert.equal(proximoCobro(anual), '2027-03-05');
  assert.equal(proximoCobro({ ...mensual, dia: 15, desde: '2026-12-15' }), '2027-01-15');
});

test('total del mes: gastos más los cobros que ya han llegado', async () => {
  await db.gastos.add({ importe: 12.5, categoria: 'comida', fecha: '2026-12-10', nota: '', createdAt: 1 });
  await db.suscripciones.bulkAdd([mensual, { ...mensual, id: 3, nombre: 'Spotify', importe: 6.49, dia: 15, desde: '2026-12-15' }]);
  const m = await cargarMes('2026-12');
  assert.equal(m.total, 18.99); // exacto: se compara con el presupuesto
  assert.deepEqual(m.reparto.map((c) => c.id), ['comida', 'suscripciones']);
});

test('importes escritos con coma o punto', () => {
  assert.deepEqual(['12,50', '12.5', ' 3 ', '0', '-2', 'hola'].map(leerImporte), [12.5, 12.5, 3, null, null, null]);
});

// ---------- Anime ----------

const serie = (campos) =>
  db.animes.add({ anilistId: 1, titulo: 'Prueba', estado: 'viendo', progreso: 10, episodios: 12, emision: 'FINISHED', updatedAt: 1, ...campos });

test('+1 cuenta el episodio hoy y el último termina la serie', async () => {
  const id = await serie();
  assert.equal(await cambiarProgreso(id, 11), 'viendo');
  assert.equal(await cambiarProgreso(id, 12), 'terminado');
  assert.deepEqual((await db.animes.get(id)).vistos, { '2026-12-23': 2 });
});

test('marcar de golpe solo cuenta los episodios si se dice que sí', async () => {
  const id = await serie();
  const saltados = await cambiarEstado(id, 'terminado');
  assert.equal(saltados, 2);
  assert.equal((await db.animes.get(id)).progreso, 12);
  assert.equal((await db.animes.get(id)).vistos, undefined);
  await contarVistosHoy(id, saltados);
  assert.deepEqual((await db.animes.get(id)).vistos, { '2026-12-23': 2 });
  // Volver a tocar el estado no suma nada más
  assert.equal(await cambiarEstado(id, 'terminado'), 0);
  assert.equal(await cambiarEstado(id, 'abandonado'), 0);
});

test('Al día salta solo hasta lo emitido', async () => {
  const id = await serie({ emision: 'RELEASING', proximo: { episodio: 8, fecha: Date.now() + 1000 }, progreso: 3 });
  assert.equal(await cambiarEstado(id, 'aldia'), 4);
});

// ---------- Resumen semanal ----------

test('el resumen compara la semana en curso con los mismos días de la anterior', async () => {
  const id = await mision({ desde: '2026-12-21' });
  await cumplir(id, '2026-12-21', '2026-12-22');
  await db.workouts.bulkAdd(['2026-12-15', '2026-12-18', '2026-12-21'].map((date) => ({ date, type: 'legs', createdAt: 1 })));
  await db.gastos.add({ importe: 20, categoria: 'ocio', fecha: '2026-12-22', nota: '', createdAt: 1 });
  await serie({ vistos: { '2026-12-22': 3, '2026-12-16': 1, '2026-12-19': 5 } });
  const { actual, anterior, enCurso } = await cargarResumenSemana('2026-12-21');
  assert.equal(enCurso, true);
  assert.equal(actual.xp, 30 + 33 + 30);
  assert.deepEqual([actual.entrenos, actual.misiones, actual.racha, actual.episodios, actual.gasto], [1, 2, 2, 3, 20]);
  // El entreno del viernes 18 y los episodios del sábado 19 aún no cuentan
  assert.deepEqual([anterior.entrenos, anterior.episodios, anterior.xp], [1, 1, 30]);
});
