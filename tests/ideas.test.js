// Ideas: carpetas, buscador y paso de la base de datos a la versión 11
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import {
  borrarCarpeta, buscarIdeas, cambiarIdea, cargarCarpetaInicial, cargarCarpetas, cargarIdeas, crearCarpeta, crearIdea,
} from '../src/modules/ideas/data.js';
import { vaciar } from './ayuda.js';

const sueltas = ({ sinClasificar: s }) => [s.pendientes, s.hechas];

afterEach(vaciar);

const carpeta = async (nombre) => db.carpetas.get(await crearCarpeta({ nombre, emoji: '💡', color: 'rojo' }));

test('la primera línea de una idea es su título', async () => {
  await crearIdea('  Jefe final \n\nTiene dos fases\ny una canción  ');
  const [i] = await cargarIdeas(null);
  assert.deepEqual([i.titulo, i.texto, i.carpeta], ['Jefe final', 'Tiene dos fases\ny una canción', null]);
});

test('Aeternus se crea una sola vez y, si se borra, no vuelve', async () => {
  await cargarCarpetaInicial();
  await cargarCarpetaInicial();
  const { carpetas } = await cargarCarpetas();
  assert.deepEqual(carpetas.map((c) => c.nombre), ['Aeternus']);
  await borrarCarpeta(carpetas[0].id);
  await cargarCarpetaInicial();
  assert.equal(await db.carpetas.count(), 0);
});

test('borrar una carpeta no borra sus ideas', async () => {
  const c = await carpeta('Viajes');
  const id = await crearIdea('Japón', c.syncId);
  await cambiarIdea(id, { hecha: true });
  await crearIdea('Islandia', c.syncId);
  assert.deepEqual((await cargarCarpetas()).carpetas.map((x) => [x.pendientes, x.hechas]), [[1, 1]]);
  await borrarCarpeta(c.id);
  assert.deepEqual(sueltas(await cargarCarpetas()), [1, 1]);
});

test('una idea cuya carpeta ya no existe sale en Sin clasificar', async () => {
  await crearIdea('Huérfana', 'carpeta-borrada-en-otro-dispositivo');
  assert.equal((await cargarIdeas(null)).length, 1);
  assert.equal((await cargarCarpetas()).sinClasificar.pendientes, 1);
});

test('las fijadas van arriba y el buscador ignora tildes y mayúsculas', async () => {
  const c = await carpeta('Aeternus');
  const id = await crearIdea('Espíritu del bosque', c.syncId);
  await crearIdea('Mapa', c.syncId);
  await cambiarIdea(id, { fijada: true });
  assert.equal((await cargarIdeas(c.syncId))[0].titulo, 'Espíritu del bosque');
  assert.deepEqual((await buscarIdeas('ESPIRITU aeternus')).map((i) => i.id), [id]);
  assert.equal((await buscarIdeas('dragón')).length, 0);
});

test('al actualizar desde la versión 10 se conservan los datos y se vuelve a descargar todo', async () => {
  // Se recrea la base de datos como estaba antes de Ideas
  db.close();
  await db.delete();
  const { default: Dexie } = await import('dexie');
  const vieja = new Dexie('hoshi');
  vieja.version(10).stores({ gastos: '++id, &syncId, fecha, categoria, createdAt', syncMeta: 'key' });
  await vieja.table('gastos').add({ syncId: 'g', importe: 5, fecha: '2026-12-01', categoria: 'otros', createdAt: 1 });
  await vieja.table('syncMeta').put({ key: 'cursor', value: 140 });
  vieja.close();
  await db.open();
  assert.equal((await db.gastos.toArray())[0].importe, 5);
  assert.equal((await db.syncMeta.get('cursor')).value, 0);
  assert.equal(await db.ideas.count(), 0);
});
