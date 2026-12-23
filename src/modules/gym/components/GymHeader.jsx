// Cabecera del apartado Gym: la imagen del usuario con efecto de viñeta de manga.
// Por defecto muestra la imagen original; se puede cambiar por otra de la galería.
import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import cabeceraOriginal from '../assets/cabecera.jpg'; // Vite la incluye en el build y devuelve su URL
import bannerOjos from '../assets/banner-ojos.jpg'; // la del PC
import { cargarCabecera, guardarCabecera, restaurarCabecera } from '../data.js';
import { redimensionarImagen } from '../../../shared/imagen.js';
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import gym from '../gym.module.css';
import styles from './GymHeader.module.css';

export default function GymHeader() {
  const inputRef = useRef(null);
  const [cargando, setCargando] = useState(false);
  const personalizada = useLiveQuery(cargarCabecera); // Blob o undefined

  // Un Blob no se puede poner directamente en <img>: se crea una URL temporal
  // y se libera cuando cambia la imagen o se cierra la pantalla.
  const [urlPersonalizada, setUrlPersonalizada] = useState(null);
  useEffect(() => {
    if (!personalizada) {
      setUrlPersonalizada(null);
      return;
    }
    const url = URL.createObjectURL(personalizada);
    setUrlPersonalizada(url);
    return () => URL.revokeObjectURL(url);
  }, [personalizada]);

  const elegir = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = ''; // permite volver a elegir la misma foto
    if (!archivo) return;
    setCargando(true);
    try {
      await guardarCabecera(await redimensionarImagen(archivo, 1200));
    } catch {
      alert('No se pudo usar esa imagen. Prueba con otra.');
    } finally {
      setCargando(false);
    }
  };

  const restaurar = () => {
    if (confirm('¿Volver a la imagen original de la cabecera?')) restaurarCabecera();
  };

  return (
    <header className={styles.cabecera} data-cabecera>
      <FotoCabecera
        // key: al cambiar de imagen se repite la animación de entrada
        key={urlPersonalizada ?? 'original'}
        className={`${styles.imagen} ${urlPersonalizada ? styles.centrada : ''}`}
        movil={urlPersonalizada ?? cabeceraOriginal}
        // Si el usuario ha elegido una foto, esa manda también en el PC
        pc={urlPersonalizada ? undefined : bannerOjos}
        encuadrePC={urlPersonalizada ? '50% 35%' : '50% 45%'}
      />
      {/* Capas encima de la imagen: trama de puntos y fundido hacia el fondo */}
      <div className={styles.trama} aria-hidden="true" />
      <div className={styles.fundido} aria-hidden="true" />
      <h1 className={`${gym.tinta} ${styles.titulo}`} data-titulo>Gym</h1>

      <div className={styles.acciones}>
        {urlPersonalizada && (
          <button className={styles.boton} onClick={restaurar} aria-label="Restaurar imagen original">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        )}
        <button
          className={styles.boton}
          onClick={() => inputRef.current.click()}
          disabled={cargando}
          aria-label="Cambiar imagen de cabecera"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </button>
      </div>

      {/* Selector de archivos oculto: en el iPhone abre la galería */}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={elegir} />
    </header>
  );
}
