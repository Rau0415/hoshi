// Utilidades de imágenes

/**
 * Redimensiona una imagen (p. ej. una foto de la galería) para que no supere
 * "maxAncho" píxeles de ancho, y la devuelve como Blob JPEG.
 * Así no guardamos fotos de 4000 px que ocuparían varios MB en el iPhone.
 */
export function redimensionarImagen(archivo, maxAncho = 1200, calidad = 0.85) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();

    img.onload = () => {
      const escala = Math.min(1, maxAncho / img.naturalWidth);
      const ancho = Math.round(img.naturalWidth * escala);
      const alto = Math.round(img.naturalHeight * escala);

      // Dibujamos la imagen en un lienzo (canvas) del nuevo tamaño y lo exportamos
      const canvas = document.createElement('canvas');
      canvas.width = ancho;
      canvas.height = alto;
      canvas.getContext('2d').drawImage(img, 0, 0, ancho, alto);
      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo convertir la imagen'))),
        'image/jpeg',
        calidad
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };

    img.src = url;
  });
}
