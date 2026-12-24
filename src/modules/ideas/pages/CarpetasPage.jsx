// Pantalla principal de Ideas: apuntar rápido, buscar y las carpetas
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { SIN_CARPETA, buscarIdeas, cargarCarpetas, colorDe, crearCarpeta } from '../data.js';
import NuevaIdea from '../components/NuevaIdea.jsx';
import FormCarpeta from '../components/FormCarpeta.jsx';
import Pegatina from '../components/Pegatina.jsx';
import Vinetas from '../components/Vinetas.jsx';
import FotoCabecera from '../../../shared/FotoCabecera.jsx';
import riyo from '../assets/riyo-mascara.jpg';
import banner from '../assets/banner-gachiakuta.jpg'; // la del PC
import enjin from '../assets/enjin-paraguas.jpg';
import ideas from '../ideas.module.css';
import styles from './CarpetasPage.module.css';

export default function CarpetasPage() {
  const navigate = useNavigate();
  const datos = useLiveQuery(cargarCarpetas);
  const [consulta, setConsulta] = useState('');
  const [creando, setCreando] = useState(false);
  const buscando = !!consulta.trim();
  const resultados = useLiveQuery(() => buscarIdeas(consulta), [consulta]);

  if (!datos) return null;
  const { carpetas, sinClasificar } = datos;
  const vinetas = carpetas.map((c) => ({ ...c, a: `carpeta/${c.id}`, color: colorDe(c) }));
  if (sinClasificar.pendientes + sinClasificar.hechas > 0) {
    vinetas.push({ ...sinClasificar, a: `carpeta/${SIN_CARPETA}`, nombre: 'Sin clasificar', emoji: '📥', dibujo: 'vertedero', color: colorDe(null) });
  }
  const total = carpetas.reduce((n, c) => n + c.pendientes, sinClasificar.pendientes);

  return (
    <>
      <header className={styles.cabecera} data-cabecera>
        <FotoCabecera movil={riyo} encuadre="50% 30%" pc={banner} encuadrePC="50% 46%" className={styles.imagen} />
        <div className={styles.fundido} aria-hidden="true" />
        <div className={styles.contenido} data-titulo>
          <h1 className={`${ideas.titulo} ${styles.titulo}`}>Ideas</h1>
          <p className={styles.lema}>
            Aquí no se tira nada{total > 0 && ` · ${total} ${total === 1 ? 'idea' : 'ideas'}`}
          </p>
        </div>
      </header>

      <div className={ideas.pagina} data-pagina>
        <NuevaIdea carpetas={carpetas} />

        {creando ? (
          <FormCarpeta
            onCancelar={() => setCreando(false)}
            onGuardar={async (nueva) => {
              const id = await crearCarpeta(nueva);
              navigate(`carpeta/${id}`);
            }}
          />
        ) : (
          <div className={styles.barra}>
            <input
              className={ideas.campo}
              type="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder="Buscar ideas"
              aria-label="Buscar en todas las ideas"
            />
            <button className={ideas.secundario} onClick={() => setCreando(true)}>Nueva carpeta</button>
          </div>
        )}

        {!buscando ? (
          <Vinetas carpetas={vinetas} onNueva={() => setCreando(true)} />
        ) : resultados?.length === 0 ? (
          <div className={ideas.vacio}>
            <img src={enjin} alt="" />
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
        )}
      </div>
    </>
  );
}
