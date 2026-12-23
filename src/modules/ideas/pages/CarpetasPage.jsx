// Pantalla principal de Ideas: apuntar rápido, buscar y las carpetas
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { SIN_CARPETA, buscarIdeas, cargarCarpetas, colorDe, crearCarpeta } from '../data.js';
import NuevaIdea from '../components/NuevaIdea.jsx';
import FormCarpeta from '../components/FormCarpeta.jsx';
import Pegatina from '../components/Pegatina.jsx';
import rudo from '../assets/rudo-grafiti.jpg';
import riyo from '../assets/riyo-tijeras.jpg';
import muro from '../assets/muro.jpg';
import ideas from '../ideas.module.css';
import styles from './CarpetasPage.module.css';

// Cada carpeta enseña un trozo distinto del mismo muro
const TROZOS = ['0% 0%', '100% 100%', '0% 100%', '100% 0%', '0% 70%'];

function Carpeta({ a, nombre, emoji, color, pendientes, trozo }) {
  return (
    <Link to={a} className={styles.carpeta} style={{ '--spray': color, '--muro': `url(${muro})`, '--trozo': TROZOS[trozo % TROZOS.length] }}>
      {emoji && <span className={styles.emoji} aria-hidden="true">{emoji}</span>}
      <span className={styles.nombre}>{nombre}</span>
      <span className={styles.cuenta}>{pendientes} {pendientes === 1 ? 'idea' : 'ideas'}</span>
    </Link>
  );
}

export default function CarpetasPage() {
  const navigate = useNavigate();
  const datos = useLiveQuery(cargarCarpetas);
  const [consulta, setConsulta] = useState('');
  const [creando, setCreando] = useState(false);
  const buscando = !!consulta.trim();
  const resultados = useLiveQuery(() => buscarIdeas(consulta), [consulta]);

  if (!datos) return null;
  const { carpetas, sinClasificar } = datos;
  const total = carpetas.reduce((n, c) => n + c.pendientes, sinClasificar.pendientes);

  return (
    <>
      <header className={styles.cabecera} data-cabecera>
        <img data-fondo src={rudo} alt="" />
        <img className={styles.imagen} src={rudo} style={{ objectPosition: '50% 20%' }} alt="" />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.contenido} data-titulo>
          <h1 className={`${ideas.titulo} ${styles.titulo}`}>Ideas</h1>
          <p className={styles.lema}>
            Aquí no se tira nada{total > 0 && ` · ${total} ${total === 1 ? 'idea' : 'ideas'}`}
          </p>
        </div>
      </header>

      <div className={`${ideas.pagina} ${styles.conLateral}`} data-pagina="dos">
        <div data-columna="fija">
          <NuevaIdea carpetas={carpetas} />
          <input
            className={ideas.campo}
            type="search"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            placeholder="Buscar en todas las ideas"
            aria-label="Buscar en todas las ideas"
          />
        </div>

        <div data-columna>
          {buscando ? (
            resultados?.length === 0 ? (
              <div className={ideas.vacio}>
                <img src={riyo} alt="" />
                <p>Nada con «{consulta.trim()}». Prueba con otra palabra.</p>
              </div>
            ) : (
              <div className={ideas.lista}>
                {resultados?.map((i) => (
                  <Pegatina
                    key={i.id}
                    idea={i}
                    color={colorDe(i.deCarpeta)}
                    carpeta={i.deCarpeta ? `${i.deCarpeta.emoji} ${i.deCarpeta.nombre}` : 'Sin clasificar'}
                  />
                ))}
              </div>
            )
          ) : (
            <>
              <nav className={styles.carpetas} aria-label="Carpetas">
                {sinClasificar.pendientes + sinClasificar.hechas > 0 && (
                  <Carpeta a={`carpeta/${SIN_CARPETA}`} nombre="Sin clasificar" color={colorDe(null)} pendientes={sinClasificar.pendientes} trozo={4} />
                )}
                {carpetas.map((c, i) => (
                  <Carpeta key={c.id} a={`carpeta/${c.id}`} nombre={c.nombre} emoji={c.emoji} color={colorDe(c)} pendientes={c.pendientes} trozo={i} />
                ))}
              </nav>
              {creando ? (
                <FormCarpeta
                  onCancelar={() => setCreando(false)}
                  onGuardar={async (nueva) => {
                    const id = await crearCarpeta(nueva);
                    navigate(`carpeta/${id}`);
                  }}
                />
              ) : (
                <button className={ideas.secundario} onClick={() => setCreando(true)}>Nueva carpeta</button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
