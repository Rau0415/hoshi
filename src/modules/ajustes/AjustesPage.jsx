// Ajustes: copia de seguridad (exportar e importar todos los datos en JSON)
// Ambientación "laboratorio de Senku" (Dr. Stone): pizarra, tiza y el verde de la petrificación.
import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { db } from '../../db/db.js';
import { exportarCopia, leerCopia, restaurarCopia } from '../../db/backup.js';
import senkuPizarra from './assets/senku-pizarra.jpg';
import senkuPiedra from './assets/senku-piedra.jpg';
import styles from './AjustesPage.module.css';

export default function AjustesPage() {
  const inputRef = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  // Mensaje tras exportar/importar: { tipo: 'ok' | 'error', texto }
  const [mensaje, setMensaje] = useState(null);

  // Lo que hay guardado ahora mismo (para saber qué se va a copiar)
  const entrenos = useLiveQuery(() => db.workouts.filter((w) => !!w.type).count());
  const animes = useLiveQuery(() => db.animes.count());

  const exportar = async () => {
    setOcupado(true);
    setMensaje(null);
    try {
      await exportarCopia();
      setMensaje({ tipo: 'ok', texto: 'Copia creada. Guárdala en Archivos o en la nube.' });
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo crear la copia.' });
    } finally {
      setOcupado(false);
    }
  };

  const importar = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    setMensaje(null);
    try {
      const { copia, resumen } = await leerCopia(archivo);
      const fecha = format(resumen.exportado, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es });
      const seguro = confirm(
        `Copia del ${fecha} con ${resumen.entrenos} entrenos.\n\n` +
          'Se BORRARÁN todos los datos actuales y se sustituirán por los de la copia. ¿Continuar?'
      );
      if (!seguro) return;
      setOcupado(true);
      await restaurarCopia(copia);
      setMensaje({ tipo: 'ok', texto: `Copia restaurada: ${resumen.entrenos} entrenos.` });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo importar la copia.' });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className={styles.laboratorio}>
      {/* Cabecera: Senku ante la pizarra llena de fórmulas */}
      <header className={styles.cabecera}>
        <img className={styles.cabeceraImagen} src={senkuPizarra} alt="" />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.cabeceraTexto}>
          <h1 className={styles.titulo}>Ajustes</h1>
          <p className={styles.lema}>10 000 millones por ciento</p>
        </div>
      </header>

      <section className={styles.pagina}>
        <h2 className={styles.subtitulo}>Copia de seguridad</h2>

        {/* Guardar: la "fórmula" de tus datos apuntada en la pizarra */}
        <div className={styles.pizarra}>
          <p className={styles.texto}>
            Tus datos solo están guardados en este dispositivo. Haz una copia de vez en cuando
            y guárdala en un sitio seguro (Archivos, iCloud…).
          </p>
          {entrenos !== undefined && animes !== undefined && (
            <ul className={styles.datos}>
              <li>
                <span className={styles.cifra}>{entrenos}</span> entrenos
              </li>
              <li>
                <span className={styles.cifra}>{animes}</span> animes
              </li>
            </ul>
          )}
          <button className={`${styles.boton} ${styles.principal}`} onClick={exportar} disabled={ocupado}>
            Exportar copia (.json)
          </button>
        </div>

        {/* Restaurar = "despetrificar": devolver a la vida los datos guardados */}
        <div className={`${styles.pizarra} ${styles.revivir}`}>
          <img className={styles.revivirImagen} src={senkuPiedra} alt="" />
          <div className={styles.revivirContenido}>
            <h3 className={styles.revivirTitulo}>Revivir datos</h3>
            <p className={styles.aviso}>Importar sustituye todos los datos actuales por los de la copia.</p>
            <button
              className={`${styles.boton} ${styles.secundario}`}
              onClick={() => inputRef.current.click()}
              disabled={ocupado}
            >
              Importar copia
            </button>
          </div>
        </div>

        {/* Selector de archivos oculto */}
        <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={importar} />

        {mensaje && (
          <p className={`${styles.mensaje} ${mensaje.tipo === 'error' ? styles.error : ''}`} role="status">
            {mensaje.texto}
          </p>
        )}
      </section>
    </div>
  );
}
