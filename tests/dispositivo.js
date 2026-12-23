// Un dispositivo simulado: un proceso aparte con el código real de la app y su propia base de
// datos en memoria. Lo maneja sync.test.js mandándole órdenes.
// DESFASE (ms): cuánto va adelantado su reloj.
const real = Date.now;
Date.now = () => real() + Number(process.env.DESFASE ?? 0);

const { db } = await import('../src/db/db.js');
const { alSincronizar, decidirInicio, leerEstado, sincronizar, sincronizarAhora, vincular } = await import('../src/sync/engine.js');

// Avisos de "Sincronizado" que habrían salido en pantalla
let avisos = [];
alSincronizar((a) => avisos.push(a));

const ordenes = {
  vincular,
  decidirInicio,
  sincronizar: async () => [await sincronizar(), leerEstado().fase],
  sincronizarAhora,
  // Los avisos desde la última vez que se preguntó
  avisos: () => avisos.splice(0),
  anadir: (tabla, fila) => db[tabla].add(fila),
  // Busca por un campo y cambia o borra lo encontrado
  cambiar: (tabla, campo, valor, cambios) => db[tabla].where(campo).equals(valor).modify(cambios),
  borrar: (tabla, campo, valor) => db[tabla].where(campo).equals(valor).delete(),
  leer: (tabla) => db[tabla].toArray(),
};

process.on('message', async ({ id, orden, args }) => {
  try {
    process.send({ id, valor: await ordenes[orden](...args) });
  } catch (e) {
    process.send({ id, error: String(e.stack ?? e) });
  }
});
process.on('disconnect', () => process.exit());
process.send({ listo: true });
