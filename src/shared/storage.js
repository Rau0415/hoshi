// Utilidades de almacenamiento

/**
 * Pide al navegador que marque los datos como "persistentes".
 * Sin esto, iOS puede borrar los datos de una web si pasa tiempo sin usarse
 * o si falta espacio. No muestra ningún aviso al usuario.
 */
export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return false;
  try {
    const yaPersistente = await navigator.storage.persisted();
    if (yaPersistente) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
