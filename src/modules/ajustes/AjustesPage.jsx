// Ajustes: copia de seguridad (exportar e importar todos los datos en JSON)
import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { db } from '../../db/db.js';
import { exportarCopia, leerCopia, restaurarCopia } from '../../db/backup.js';
import ui from '../../shared/ui.module.css';
import styles from './AjustesPage.module.css';

export default function AjustesPage() {
  const inputRef = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  // Mensaje tras exportar/importar: { tipo: 'ok' | 'error', texto }
  const [mensaje, setMensaje] = useState(null);

  // Días entrenados guardados ahora mismo (para saber qué se va a copiar)
  const entrenos = useLiveQuery(() => db.workouts.filter((w) => !!w.type).count());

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
    <section className={ui.page}>
      <header className={ui.header}>
        <h1 className={`${ui.title} ${styles.titulo}`}>Ajustes</h1>
      </header>

      <h2 className={ui.subtitle}>Copia de seguridad</h2>
      <div className={`${ui.card} ${styles.bloque}`}>
        <p className={styles.texto}>
          Tus datos solo están guardados en este dispositivo. Haz una copia de vez en cuando
          y guárdala en un sitio seguro (Archivos, iCloud…).
        </p>
        {entrenos !== undefined && (
          <p className={ui.muted}>Entrenos guardados ahora: {entrenos}</p>
        )}

        <button className={`${ui.button} ${ui.primary} ${ui.block} ${styles.boton}`} onClick={exportar} disabled={ocupado}>
          Exportar copia (.json)
        </button>
        <button
          className={`${ui.button} ${ui.block} ${styles.boton}`}
          onClick={() => inputRef.current.click()}
          disabled={ocupado}
        >
          Importar copia
        </button>
        <p className={`${ui.muted} ${styles.aviso}`}>
          Importar sustituye todos los datos actuales por los de la copia.
        </p>

        {/* Selector de archivos oculto */}
        <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={importar} />
      </div>

      {mensaje && (
        <p className={`${styles.mensaje} ${mensaje.tipo === 'error' ? styles.error : ''}`} role="status">
          {mensaje.texto}
        </p>
      )}
    </section>
  );
}
