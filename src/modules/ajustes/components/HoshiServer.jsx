// Hoshi Server: sincronización entre el iPhone y el PC (sección de Ajustes)
import { useState } from 'react';
import { format, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import { normalizarServidor } from '../../../sync/client.js';
import {
  cargarDispositivos, copiaEnServidor, decidirInicio, desvincular, pedirCodigo, revocarDispositivo, sincronizarAhora, vincular,
} from '../../../sync/engine.js';
import { useSync } from '../../../sync/useSync.js';
import Descartados from './Descartados.jsx';
import ajustes from '../AjustesPage.module.css';
import styles from './HoshiServer.module.css';

const FASES = {
  reposo: 'Esperando',
  sincronizando: 'Sincronizando…',
  conectado: 'Conectado',
  desconectado: 'PC no disponible',
  no_autorizado: 'Dispositivo no autorizado',
  version: 'Hay que actualizar',
  error: 'No se ha podido sincronizar',
};

// Qué hacer en los casos que necesitan algo del usuario
const AYUDA = {
  desconectado: 'Es normal si el PC está apagado: lo que apuntes se guarda aquí y se subirá cuando vuelva. Si está encendido, comprueba que Hoshi Server está abierto y Tailscale conectado.',
  no_autorizado: 'El servidor ya no reconoce este dispositivo. Desvincúlalo y vuelve a vincularlo con un código nuevo.',
  version: 'La app y el servidor son de versiones distintas. Cierra y vuelve a abrir Hoshi, y actualiza Hoshi Server en el PC.',
  error: 'Tus datos siguen aquí. Se volverá a intentar solo.',
};

const MENSAJES = {
  sin_conexion: 'No se encuentra el servidor. Comprueba la dirección, que Hoshi Server está abierto en el PC y que Tailscale está conectado.',
  codigo_invalido: 'Ese código no vale o ha caducado. Saca otro en el PC.',
  demasiadas: 'Demasiados intentos. Espera un minuto.',
  version: AYUDA.version,
  no_autorizado: AYUDA.no_autorizado,
};
const mensajeDe = (e) => MENSAJES[e.tipo] ?? 'Algo ha fallado. Vuelve a intentarlo.';

const cuando = (ms) =>
  ms ? format(ms, isToday(ms) ? "'hoy,' HH:mm" : "d MMM, HH:mm", { locale: es }) : 'todavía no';

const esMovil = () => window.matchMedia('(pointer: coarse)').matches;

export default function HoshiServer() {
  const sync = useSync();
  if (!sync) return null;
  return (
    <>
      <h2 className={ajustes.subtitulo}>Hoshi Server</h2>
      {!sync.vinculo && <Vincular />}
      {sync.vinculo?.sinDecidir && <Decidir vinculo={sync.vinculo} />}
      {sync.vinculo && !sync.vinculo.sinDecidir && <Panel sync={sync} />}
      {sync.conflictos.length > 0 && <Descartados lista={sync.conflictos} />}
    </>
  );
}

/** Formulario para vincular este dispositivo. */
function Vincular() {
  const [servidor, setServidor] = useState(esMovil() ? '' : 'localhost:3001');
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState(esMovil() ? 'iPhone' : 'PC');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  async function enviar(e) {
    e.preventDefault();
    const url = normalizarServidor(servidor);
    if (!url) return setError('Esa dirección no es válida. Se parece a mi-pc.red.ts.net');
    setOcupado(true);
    setError('');
    try {
      await vincular(url, codigo, nombre.trim());
    } catch (err) {
      setError(mensajeDe(err));
      setOcupado(false);
    }
  }

  return (
    <form className={ajustes.pizarra} onSubmit={enviar}>
      <p className={ajustes.texto}>
        Sincroniza Hoshi entre el iPhone y el PC, sin que tus datos pasen por ningún servidor ajeno.
      </p>
      <label className={styles.campo}>
        Dirección del servidor
        <input
          value={servidor}
          onChange={(e) => setServidor(e.target.value)}
          placeholder="mi-pc.red.ts.net"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          required
        />
      </label>
      <label className={styles.campo}>
        Código (lo da el PC)
        <input
          className={styles.codigoCampo}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="XXXX-XXXX"
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck="false"
          required
        />
      </label>
      <label className={styles.campo}>
        Nombre de este dispositivo
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} required />
      </label>
      {error && <p className={`${ajustes.mensaje} ${ajustes.error}`} role="alert">{error}</p>}
      <button className={`${ajustes.boton} ${ajustes.principal}`} disabled={ocupado}>
        {ocupado ? 'Vinculando…' : 'Vincular dispositivo'}
      </button>
    </form>
  );
}

/** El servidor ya tenía datos: se pregunta antes de tocar nada. */
function Decidir({ vinculo }) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  async function elegir(opcion) {
    if (opcion === 'reemplazar' && !confirm(`Se borrarán los datos de Hoshi en este dispositivo (${vinculo.nombre}) y se pondrán los del servidor. ¿Continuar?`)) return;
    setOcupado(true);
    setError('');
    const ok = await decidirInicio(opcion);
    if (!ok) {
      setError('No se ha podido terminar. Comprueba la conexión y vuelve a elegir.');
      setOcupado(false);
    }
  }

  return (
    <div className={ajustes.pizarra}>
      <p className={ajustes.texto}>
        Vinculado. El servidor ya tiene datos de otro dispositivo. ¿Qué hago con los de este?
      </p>
      <button className={`${ajustes.boton} ${ajustes.principal}`} onClick={() => elegir('reemplazar')} disabled={ocupado}>
        Usar los del servidor
      </button>
      <p className={ajustes.aviso}>Lo normal en un dispositivo nuevo. Los datos de aquí se sustituyen.</p>
      <button className={`${ajustes.boton} ${ajustes.secundario}`} onClick={() => elegir('fusionar')} disabled={ocupado}>
        Juntar los dos
      </button>
      <p className={ajustes.aviso}>Añade lo que solo está aquí. Si algo está en los dos, manda el servidor.</p>
      {error && <p className={`${ajustes.mensaje} ${ajustes.error}`} role="alert">{error}</p>}
    </div>
  );
}

/** Estado de la sincronización y acciones. */
function Panel({ sync }) {
  const { fase, vinculo, pendientes, ultimaSync, ultimaCopia } = sync;
  const [dispositivos, setDispositivos] = useState(null);
  const [codigo, setCodigo] = useState(null);
  const [aviso, setAviso] = useState(null); // { texto, error }
  const sinServidor = fase !== 'conectado';

  /** Ejecuta una acción que necesita el servidor y enseña el resultado. */
  async function hacer(accion, exito) {
    setAviso(null);
    try {
      await accion();
      if (exito) setAviso({ texto: exito });
    } catch (e) {
      setAviso({ texto: mensajeDe(e), error: true });
    }
  }

  const verDispositivos = () =>
    dispositivos ? setDispositivos(null) : hacer(async () => setDispositivos(await cargarDispositivos()));

  const quitar = (d) =>
    confirm(`¿Quitar «${d.nombre}»? Dejará de sincronizar, pero conservará sus datos.`) &&
    hacer(async () => {
      await revocarDispositivo(d.id);
      setDispositivos(await cargarDispositivos());
    });

  return (
    <div className={ajustes.pizarra}>
      <dl className={styles.estado}>
        <dt>Estado</dt>
        <dd className={fase === 'conectado' ? styles.bien : ''} role="status">{FASES[fase]}</dd>
        <dt>Dispositivo</dt>
        <dd>{vinculo.nombre}</dd>
        <dt>Última sincronización</dt>
        <dd>{cuando(ultimaSync)}</dd>
        <dt>Cambios pendientes</dt>
        <dd>{pendientes}</dd>
        <dt>Copia en el PC</dt>
        <dd>{cuando(ultimaCopia)}</dd>
      </dl>
      {AYUDA[fase] && <p className={ajustes.aviso}>{AYUDA[fase]}</p>}

      <button
        className={`${ajustes.boton} ${ajustes.principal}`}
        onClick={sincronizarAhora}
        disabled={fase === 'sincronizando'}
      >
        Sincronizar ahora
      </button>

      <div className={styles.acciones}>
        <button onClick={() => hacer(async () => setCodigo(await pedirCodigo()))} disabled={sinServidor}>
          Vincular otro dispositivo
        </button>
        <button onClick={verDispositivos} disabled={sinServidor && !dispositivos} aria-expanded={!!dispositivos}>
          Dispositivos
        </button>
        <button onClick={() => hacer(copiaEnServidor, 'Copia de seguridad hecha en el PC.')} disabled={sinServidor}>
          Crear copia en el PC
        </button>
        <button
          onClick={() =>
            confirm('¿Desvincular este dispositivo? Dejará de sincronizar, pero sus datos se quedan aquí.') && desvincular()
          }
        >
          Desvincular
        </button>
      </div>

      {codigo && (
        <p className={styles.codigo}>
          <span>{codigo.codigo}</span>
          Escríbelo en el otro dispositivo, en Ajustes. Vale {codigo.minutos} minutos.
        </p>
      )}

      {dispositivos && (
        <ul className={styles.dispositivos}>
          {dispositivos.map((d) => (
            <li key={d.id}>
              <span>
                {d.nombre}
                <small>{d.actual ? 'Este dispositivo' : `Visto: ${cuando(d.visto)}`}</small>
              </span>
              {!d.actual && <button onClick={() => quitar(d)}>Quitar</button>}
            </li>
          ))}
        </ul>
      )}

      {aviso && (
        <p className={`${ajustes.mensaje} ${aviso.error ? ajustes.error : ''}`} role="status">{aviso.texto}</p>
      )}
    </div>
  );
}
