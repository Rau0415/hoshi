// Ajustes: copia de seguridad (exportar e importar todos los datos en JSON)
// Ambientación "laboratorio de Senku" (Dr. Stone): pizarra, tiza y el verde de la petrificación.
import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  DATOS, contarDatos, exportarCopia, leerCopia, restaurarCopia, textoResumen,
} from '../../db/backup.js';
import { useSync } from '../../sync/useSync.js';
import HoshiServer from './components/HoshiServer.jsx';
import senkuPizarra from './assets/senku-pizarra.jpg';
import bannerSenku from './assets/banner-senku.jpg'; // la del PC
import FotoCabecera from '../../shared/FotoCabecera.jsx';
import senkuPiedra from './assets/senku-piedra.jpg';
import styles from './AjustesPage.module.css';

export default function AjustesPage() {
  const inputRef = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  // Mensaje tras exportar/importar: { tipo: 'ok' | 'error', texto }
  const [mensaje, setMensaje] = useState(null);

  // Lo que hay guardado ahora mismo (para saber qué se va a copiar)
  const cuentas = useLiveQuery(contarDatos);
  const vinculado = !!useSync()?.vinculo;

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
        `Copia del ${fecha} con ${textoResumen(resumen.cuentas)}.\n\n` +
          'Se BORRARÁN todos los datos actuales y se sustituirán por los de la copia. ' +
          (vinculado ? 'También en tus otros dispositivos al sincronizar. ' : '') +
          '¿Continuar?'
      );
      if (!seguro) return;
      setOcupado(true);
      await restaurarCopia(copia);
      setMensaje({ tipo: 'ok', texto: `Copia restaurada: ${textoResumen(resumen.cuentas)}.` });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo importar la copia.' });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className={styles.laboratorio}>
      {/* Cabecera: Senku ante la pizarra llena de fórmulas */}
      <header className={styles.cabecera} data-cabecera>
        <FotoCabecera movil={senkuPizarra} pc={bannerSenku} encuadrePC="50% 22%" className={styles.cabeceraImagen} />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.cabeceraTexto} data-titulo>
          <h1 className={styles.titulo}>Ajustes</h1>
          <p className={styles.lema}>10 000 millones por ciento</p>
        </div>
      </header>

      <section className={styles.pagina} data-pagina="dos" data-nivel>
        <div data-columna>
        <h2 className={styles.subtitulo}>Copia de seguridad</h2>

        {/* Guardar: la "fórmula" de tus datos apuntada en la pizarra */}
        <div className={styles.pizarra}>
          <p className={styles.texto}>
            {vinculado
              ? 'Sincronizar no es lo mismo que tener una copia: si borras algo, se borra en todos. '
              : 'Tus datos solo están guardados en este dispositivo. '}
            Haz una copia de vez en cuando
            y guárdala en un sitio seguro (Archivos, iCloud…).
          </p>
          {cuentas && (
            <ul className={styles.datos}>
              {DATOS.map((d) => (
                <li key={d.id}>
                  <span className={styles.cifra}>{cuentas[d.id]}</span>{' '}
                  {cuentas[d.id] === 1 ? d.uno : d.varios}
                </li>
              ))}
            </ul>
          )}
          <button className={`${styles.boton} ${styles.principal}`} onClick={exportar} disabled={ocupado}>
            Exportar copia (.json)
          </button>
        </div>

        </div>

        {/* En el PC va debajo, a todo el ancho */}
        <div data-columna className={styles.restaurar}>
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

        {mensaje && (
          <p className={`${styles.mensaje} ${mensaje.tipo === 'error' ? styles.error : ''}`} role="status">
            {mensaje.texto}
          </p>
        )}

        </div>

        <div data-columna>
          <HoshiServer />
        </div>

        {/* Selector de archivos oculto */}
        <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={importar} />

      </section>
    </div>
  );
}
