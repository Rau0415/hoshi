// El Libro: la colección de cartas conseguidas (links ya vistos), en sus casillas
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { cargarLinks } from '../data.js';
import LinksHeader from '../components/LinksHeader.jsx';
import Carta from '../components/Carta.jsx';
import gonKillua from '../assets/gon-killua.jpg';
import bannerGrupo from '../assets/banner-grupo.jpg'; // la del PC
import hisoka from '../assets/hisoka.jpg';
import styles from './LibroPage.module.css';

export default function LibroPage() {
  const navigate = useNavigate();
  const vistas = useLiveQuery(() => cargarLinks('vista'));

  if (!vistas) return null;

  return (
    <>
      <LinksHeader imagen={gonKillua} encuadre="50% 45%" imagenPC={bannerGrupo} encuadrePC="50% 75%" titulo="Libro" subtitulo="Cartas conseguidas">
        <p className={styles.contador}>
          {vistas.length} {vistas.length === 1 ? 'carta conseguida' : 'cartas conseguidas'}
        </p>
      </LinksHeader>

      <div className={styles.pagina} data-pagina>
        <button className={styles.volver} onClick={() => navigate('/links')}>‹ Cartas por ver</button>

        {vistas.length === 0 ? (
          <div className={styles.vacio}>
            <img src={hisoka} alt="" />
            <p>Tu Libro está vacío… por ahora. Marca una carta como vista para conseguirla.</p>
          </div>
        ) : (
          // Las casillas del Libro, como el álbum de Greed Island
          <ul className={styles.libro}>
            {vistas.map((l) => (
              <li key={l.id} className={styles.casilla}>
                <Carta link={l} conseguida onClick={() => navigate(`/links/carta/${l.id}`)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
