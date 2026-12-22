// Las imágenes (Blob) no caben en un JSON: se convierten a texto base64 y al revés.
// Lo usan la copia de seguridad y la sincronización.

// Convierte un Blob en { __blob, tipo, base64 } para poder meterlo en un JSON
function blobABase64(blob) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => {
      // El resultado es "data:image/jpeg;base64,XXXX": nos quedamos con XXXX
      const base64 = String(lector.result).split(',')[1];
      resolve({ __blob: true, tipo: blob.type, base64 });
    };
    lector.onerror = () => reject(lector.error);
    lector.readAsDataURL(blob);
  });
}

function base64ABlob({ tipo, base64 }) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: tipo });
}

// Recorre los campos de una fila y convierte los Blob (y al revés al importar)
export async function serializarFila(fila) {
  const copia = { ...fila };
  for (const [campo, valor] of Object.entries(copia)) {
    if (valor instanceof Blob) copia[campo] = await blobABase64(valor);
  }
  return copia;
}

export function deserializarFila(fila) {
  const copia = { ...fila };
  for (const [campo, valor] of Object.entries(copia)) {
    if (valor && typeof valor === 'object' && valor.__blob) copia[campo] = base64ABlob(valor);
  }
  return copia;
}
