// Una carpeta por dentro: apuntar en ella y ver sus ideas, por hacer o hechas
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { SIN_CARPETA, borrarCarpeta, cambiarCarpeta, cargarCarpeta, cargarIdeas, colorDe } from '../data.js';
import NuevaIdea from '../components/NuevaIdea.jsx';
import FormCarpeta from '../components/FormCarpeta.jsx';
import Dibujo from '../components/Dibujo.jsx';
import Pegatina from '../components/Pegatina.jsx';
import riyo from '../assets/riyo-tijeras.jpg';
import rudo from '../assets/rudo-mirada.jpg';
import useDeslizarPestanas from '../../../shared/useDeslizarPestanas.js';
import ideas from '../ideas.module.css';
import styles from './CarpetaPage.module.css';

const PESTANAS = [{ id: 'ideas', nombre: 'Ideas' }, { id: 'hechas', nombre: 'Hechas' }];

export default function CarpetaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [editando, setEditando] = useState(false);
  const suelta = id === SIN_CARPETA;
  // undefined = cargando; carpeta null = no existe
  const datos = useLiveQuery(async () => {
    const carpeta = suelta ? { nombre: 'Sin clasificar', emoji: '📥', dibujo: 'vertedero', syncId: null } : await cargarCarpeta(Number(id));
    return { carpeta, lista: carpeta ? await cargarIdeas(carpeta.syncId) : [] };
  }, [id]);

  const pestana = params.get('ver') === 'hechas' ? 'hechas' : 'ideas';
  const ir = (p) => setParams(p === 'hechas' ? { ver: 'hechas' } : {}, { replace: true });
  useDeslizarPestanas(PESTANAS.map((p) => p.id), pestana, ir);

  if (!datos) return null;
  const { carpeta, lista } = datos;
  const volver = <button className={ideas.volver} onClick={() => navigate('/ideas')}>‹ Carpetas</button>;
  if (!carpeta) {
    return (
      <div className={ideas.pagina} data-pagina="ficha">
        {volver}
        <p>Esta carpeta ya no existe.</p>
      </div>
    );
  }

  const hechas = lista.filter((i) => i.hecha);
  const cuentas = { ideas: lista.length - hechas.length, hechas: hechas.length };
  const visibles = pestana === 'hechas' ? hechas : lista.filter((i) => !i.hecha);
  const color = colorDe(carpeta);

  const borrar = async () => {
    if (!window.confirm(`¿Borrar la carpeta «${carpeta.nombre}»? Sus ideas no se borran: pasan a «Sin clasificar».`)) return;
    await borrarCarpeta(carpeta.id);
    navigate('/ideas', { replace: true });
  };

  return (
    <div className={ideas.pagina} data-pagina style={{ '--color': color }}>
      {volver}
      <header className={styles.portada}>
        <div className={styles.dentro}>
          <Dibujo dibujo={carpeta.dibujo} foto={carpeta.foto} className={styles.dibujo} />
          <h1 className={`${ideas.titulo} ${styles.titulo}`}>{carpeta.nombre}</h1>
          <p className={styles.cuenta}>
            {carpeta.emoji && <span aria-hidden="true">{carpeta.emoji} </span>}
            {cuentas.ideas} {cuentas.ideas === 1 ? 'idea' : 'ideas'}
          </p>
        </div>
        {!suelta && !editando && <button className={ideas.secundario} onClick={() => setEditando(true)}>Editar</button>}
      </header>

      {editando ? (
        <FormCarpeta
          carpeta={carpeta}
          onCancelar={() => setEditando(false)}
          onGuardar={async (cambios) => {
            await cambiarCarpeta(carpeta.id, cambios);
            setEditando(false);
          }}
        >
          <button type="button" className={`${ideas.secundario} ${ideas.peligro}`} onClick={borrar}>Borrar carpeta</button>
        </FormCarpeta>
      ) : (
        <NuevaIdea carpeta={carpeta.syncId} />
      )}

      <div className={styles.pestanas} role="tablist" aria-label="Ideas de la carpeta">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={pestana === p.id}
            className={`${styles.pestana} ${pestana === p.id ? styles.activa : ''}`}
            onClick={() => ir(p.id)}
          >
            {p.nombre} · {cuentas[p.id]}
          </button>
        ))}
      </div>

      {visibles.length ? (
        <div className={ideas.lista}>
          {visibles.map((i) => <Pegatina key={i.id} idea={i} color={color} />)}
        </div>
      ) : (
        <div className={ideas.vacio}>
          <img src={pestana === 'hechas' ? rudo : riyo} alt="" />
          <p>{pestana === 'hechas' ? 'Cuando hagas realidad una idea, márcala y saldrá aquí.' : 'Aquí todavía no hay nada. Apunta arriba la primera idea.'}</p>
        </div>
      )}
    </div>
  );
}
