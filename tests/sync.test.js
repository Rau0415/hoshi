// Sincronización: Hoshi Server de verdad (con una base de datos temporal, nunca la del usuario)
// y dos dispositivos simulados. El "pc" tiene el reloj dos horas adelantado a propósito.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fork, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const raiz = path.join(import.meta.dirname, '..');
const temporal = fs.mkdtempSync(path.join(os.tmpdir(), 'hoshi-pruebas-'));
const PUERTO = 39_157; // distinto del de Hoshi Server (3001), que puede estar en marcha
const URL_SERVIDOR = `http://127.0.0.1:${PUERTO}`;
const entorno = {
  ...process.env,
  PUERTO: String(PUERTO),
  CARPETA_DATOS: path.join(temporal, 'data'),
  CARPETA_COPIAS: path.join(temporal, 'backups'),
};

let servidor;
async function arrancar() {
  servidor = fork(path.join(raiz, 'server/index.js'), { env: entorno, execArgv: ['--no-warnings'], silent: true });
  servidor.stdout.resume();
  servidor.stderr.pipe(process.stderr);
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${URL_SERVIDOR}/api/v1/health`).then((r) => r.ok, () => false)) return;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  throw new Error('Hoshi Server no arranca');
}
async function parar() {
  const cerrado = once(servidor, 'exit');
  servidor.kill();
  await cerrado;
}

function codigo() {
  const r = spawnSync(process.execPath, ['--no-warnings', path.join(raiz, 'server/codigo.js')], { env: entorno, encoding: 'utf8' });
  return /[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(r.stdout)[0];
}

const procesos = [];
async function dispositivo(desfase) {
  const p = fork(path.join(import.meta.dirname, 'dispositivo.js'), {
    env: { ...process.env, DESFASE: String(desfase) },
    execArgv: ['--no-warnings', '--import', './tests/preparar.js'],
    cwd: raiz,
  });
  procesos.push(p);
  await once(p, 'message');
  let ultimo = 0;
  const espera = new Map();
  p.on('message', ({ id, valor, error }) => {
    const { ok, mal } = espera.get(id);
    if (error) mal(new Error(error));
    else ok(valor);
  });
  // movil.leer('gastos') → manda la orden y espera la respuesta
  return new Proxy({}, {
    get: (_, orden) => orden === 'then' ? undefined : (...args) =>
      new Promise((ok, mal) => {
        espera.set(++ultimo, { ok, mal });
        p.send({ id: ultimo, orden, args });
      }),
  });
}

let movil;
let pc;
/** Sincroniza en orden y comprueba que no falla. */
async function sync(...lista) {
  for (const d of lista) assert.deepEqual(await d.sincronizar(), [true, 'conectado']);
}
// Para que un cambio sea claramente posterior: el servidor calcula cuándo se hizo con lo que tarda
// en llegar, y con menos margen (eran 30 ms) la prueba fallaba si el equipo de GitHub iba lento
const pausa = () => new Promise((ok) => setTimeout(ok, 400));
const gasto = async (d, nota) => (await d.leer('gastos')).find((g) => g.nota === nota);

before(async () => {
  await arrancar();
  [movil, pc] = await Promise.all([dispositivo(0), dispositivo(2 * 3_600_000)]);
  await movil.anadir('misiones', { nombre: 'Leer', desde: '2026-12-01', borradaEn: null, createdAt: 1 });
  await movil.anadir('cumplidas', { misionId: 1, fecha: '2026-12-22', createdAt: 1 });
  // El pc ya tenía otra misión: los números de las misiones no coinciden entre dispositivos
  await pc.anadir('misiones', { nombre: 'De antes', desde: '2026-12-01', borradaEn: null, createdAt: 1 });
  assert.equal(await movil.vincular(URL_SERVIDOR, codigo(), 'iPhone'), false);
  await sync(movil);
  assert.equal(await pc.vincular(URL_SERVIDOR, codigo(), 'PC'), true);
  assert.equal(await pc.decidirInicio('reemplazar'), true);
});

after(async () => {
  procesos.forEach((p) => p.kill());
  await parar();
  fs.rmSync(temporal, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test('un dispositivo nuevo recibe todo, con cada día en su misión', async () => {
  const misiones = await pc.leer('misiones');
  assert.deepEqual(misiones.map((m) => m.nombre), ['Leer']);
  assert.equal((await pc.leer('cumplidas'))[0].misionId, misiones[0].id);
});

test('sin token no se accede a nada', async () => {
  const r = await fetch(`${URL_SERVIDOR}/api/v1/sync/pull?since=0`, { headers: { 'X-Hoshi-Protocolo': '1' } });
  assert.equal(r.status, 401);
});

test('añadir, cambiar y borrar llegan al otro, y lo borrado no reaparece', async () => {
  await movil.anadir('gastos', { importe: 5, categoria: 'comida', fecha: '2026-12-22', nota: 'a', createdAt: 1 });
  await sync(movil, pc);
  assert.equal((await gasto(pc, 'a')).importe, 5);
  await pc.cambiar('gastos', 'fecha', '2026-12-22', { importe: 7 });
  await sync(pc, movil);
  assert.equal((await gasto(movil, 'a')).importe, 7);
  await movil.borrar('gastos', 'fecha', '2026-12-22');
  await sync(movil, pc, movil, pc);
  assert.equal(await gasto(pc, 'a'), undefined);
  assert.equal(await gasto(movil, 'a'), undefined);
});

test('cambios en campos distintos del mismo registro se juntan', async () => {
  await movil.anadir('gastos', { importe: 1, categoria: 'ocio', fecha: '2026-12-01', nota: 'b', createdAt: 1 });
  await sync(movil, pc);
  await movil.cambiar('gastos', 'fecha', '2026-12-01', { importe: 2 });
  await pc.cambiar('gastos', 'fecha', '2026-12-01', { categoria: 'casa' });
  await sync(movil, pc, movil);
  for (const d of [movil, pc]) {
    const g = await gasto(d, 'b');
    assert.deepEqual([g.importe, g.categoria], [2, 'casa']);
    assert.equal((await d.leer('syncConflicts')).length, 0);
  }
});

test('en el mismo campo gana lo último que se hizo, aunque se suba antes, y se guarda lo otro', async () => {
  await movil.anadir('gastos', { importe: 10, categoria: 'super', fecha: '2026-12-02', nota: 'c', createdAt: 1 });
  await sync(movil, pc);
  await movil.cambiar('gastos', 'fecha', '2026-12-02', { importe: 11 });
  await pausa();
  await pc.cambiar('gastos', 'fecha', '2026-12-02', { importe: 12 }); // el último
  await sync(pc, movil, pc);
  assert.equal((await gasto(movil, 'c')).importe, 12);
  assert.equal((await gasto(pc, 'c')).importe, 12);
  assert.deepEqual((await movil.leer('syncConflicts')).map((x) => x.datos.importe), [11]);

  // Al revés: el pc lo toca antes, y su reloj adelantado no le da la razón
  await pc.cambiar('gastos', 'fecha', '2026-12-02', { importe: 20 });
  await pausa();
  await movil.cambiar('gastos', 'fecha', '2026-12-02', { importe: 21 });
  await sync(pc, movil, pc);
  assert.equal((await gasto(movil, 'c')).importe, 21);
  assert.equal((await gasto(pc, 'c')).importe, 21);
});

test('el mismo entreno marcado en los dos sitios no se duplica', async () => {
  await movil.anadir('workouts', { date: '2026-12-23', type: 'push', notes: '', createdAt: 1 });
  await pausa();
  await pc.anadir('workouts', { date: '2026-12-23', type: 'legs', notes: '', createdAt: 2 });
  await sync(movil, pc, movil);
  for (const d of [movil, pc]) assert.deepEqual((await d.leer('workouts')).map((w) => w.type), ['legs']);
});

test('las ideas llegan al otro dentro de su carpeta', async () => {
  await movil.anadir('carpetas', { syncId: 'carpeta:aeternus', nombre: 'Aeternus', emoji: '', color: 'amarillo', createdAt: 1 });
  await movil.anadir('ideas', { titulo: 'Jefe', texto: '', carpeta: 'carpeta:aeternus', fijada: false, hecha: false, createdAt: 1, updatedAt: 1 });
  // El otro también creó la carpeta inicial por su cuenta: no se duplica
  await pc.anadir('carpetas', { syncId: 'carpeta:aeternus', nombre: 'Aeternus', emoji: '', color: 'amarillo', createdAt: 2 });
  await sync(movil, pc, movil);
  assert.equal((await pc.leer('carpetas')).length, 1);
  assert.equal((await pc.leer('ideas'))[0].carpeta, 'carpeta:aeternus');
});

test('con el servidor apagado los cambios esperan y se suben después', async () => {
  await parar();
  await movil.anadir('gastos', { importe: 3, categoria: 'otros', fecha: '2026-12-03', nota: 'd', createdAt: 1 });
  assert.deepEqual(await movil.sincronizar(), [false, 'desconectado']);
  assert.equal((await movil.leer('syncQueue')).length, 1);
  await arrancar();
  await sync(movil, pc);
  assert.equal((await gasto(pc, 'd')).importe, 3);
  assert.equal((await movil.leer('syncQueue')).length, 0);
});

test('"Sincronizado" avisa si llega algo o si se pide, no en cada pasada automática', async () => {
  await sync(movil, pc, movil);
  await Promise.all([movil.avisos(), pc.avisos()]);
  await movil.anadir('gastos', { importe: 9, categoria: 'comida', fecha: '2026-12-22', nota: 'aviso', createdAt: 1 });
  await sync(movil);
  assert.deepEqual(await movil.avisos(), []); // subir lo propio, en silencio
  await sync(pc);
  assert.deepEqual(await pc.avisos(), [{ recibidos: 1, enviados: 0 }]);
  await sync(pc);
  assert.deepEqual(await pc.avisos(), []);
  await pc.sincronizarAhora(); // con el botón, siempre
  assert.deepEqual(await pc.avisos(), [{ recibidos: 0, enviados: 0 }]);
});
