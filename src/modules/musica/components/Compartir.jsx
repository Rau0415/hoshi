// Botones para pasar una canción o playlist a otro móvil:
// - Compartir: abre el menú Compartir del iPhone (AirDrop, Mensajes…)
// - QR: muestra un código grande con el link para escanearlo con la cámara
//   (se genera en el propio móvil con la librería "qrcode", que se carga solo al pulsar el botón)
import { useEffect, useState } from 'react';
import { linkPrincipal } from '../data.js';
import musica from '../musica.module.css';
import styles from './Compartir.module.css';

export default function Compartir({ cancion }) {
  const [qr, setQr] = useState(null); // imagen del QR (data URL) cuando está abierto
  const [copiado, setCopiado] = useState(false);
  const puedeCompartir = typeof navigator.share === 'function';

  const compartir = async () => {
    try {
      await navigator.share({ title: cancion.titulo, url: linkPrincipal(cancion) });
    } catch {
      // El usuario ha cancelado el menú: no pasa nada
    }
  };

  // Sin menú Compartir (p. ej. en el PC): se copia el link
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(linkPrincipal(cancion));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      window.prompt('Copia el link:', linkPrincipal(cancion));
    }
  };

  const abrirQr = async () => {
    const { default: QRCode } = await import('qrcode');
    const img = await QRCode.toDataURL(linkPrincipal(cancion), {
      width: 720,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#120b1c', light: '#f4f1ff' },
    });
    setQr(img);
  };

  return (
    <>
      <div className={styles.botones}>
        {puedeCompartir ? (
          <button className={musica.secundario} onClick={compartir}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12M7 8l5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
            </svg>
            Compartir
          </button>
        ) : (
          <button className={musica.secundario} onClick={copiar}>
            {copiado ? '¡Copiado!' : 'Copiar link'}
          </button>
        )}
        <button className={musica.secundario} onClick={abrirQr}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" /><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2" />
          </svg>
          Código QR
        </button>
      </div>

      {qr && <VentanaQr qr={qr} cancion={cancion} onCerrar={() => setQr(null)} />}
    </>
  );
}

function VentanaQr({ qr, cancion, onCerrar }) {
  // Cerrar con Escape (en el PC)
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  return (
    <div className={styles.fondo} role="dialog" aria-modal="true" aria-label="Código QR" onClick={onCerrar}>
      <div className={styles.ventana} onClick={(e) => e.stopPropagation()}>
        <button className={styles.cerrar} onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
            strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <p className={styles.titulo}>{cancion.titulo}</p>
        {cancion.artista && <p className={styles.artista}>{cancion.artista}</p>}
        <img className={styles.qr} src={qr} alt={`Código QR de ${linkPrincipal(cancion)}`} />
        <p className={styles.ayuda}>Que lo escaneen con la cámara del móvil</p>
      </div>
    </div>
  );
}
