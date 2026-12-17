// Hook: convierte un Blob (p. ej. una imagen guardada en IndexedDB) en una URL
// que se puede poner en <img src>. La URL se libera sola al cambiar o desaparecer.
import { useEffect, useState } from 'react';

export function useObjectUrl(blob) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!(blob instanceof Blob)) {
      setUrl(null);
      return;
    }
    const nueva = URL.createObjectURL(blob);
    setUrl(nueva);
    return () => URL.revokeObjectURL(nueva);
  }, [blob]);
  return url;
}
