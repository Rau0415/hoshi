// Inicio: pantalla de entrada de Hoshi. Un mosaico con una tarjeta por apartado,
// con la foto de su cabecera y un dato vivo. Sustituye a la barra inferior.
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import gym from '../gym/assets/cabecera.jpg';
import anime from '../anime/assets/lucy-luna.jpg';
import sistema from '../sistema/assets/jinwoo-dagas.jpg';
import links from '../links/assets/gon-pescando.jpg';
import musica from '../musica/assets/reze-lluvia.jpg';
import economia from '../economia/assets/rimuru-perfil.jpg';
import calendario from '../calendario/assets/frieren-bosque.jpg';
import ajustes from '../ajustes/assets/senku-pizarra.jpg';
import { cargarResumen } from './datos.js';
import { crearMisionesBase } from '../sistema/data.js';
import styles from './InicioPage.module.css';

// Para añadir un apartado: se añade aquí (y su ruta en App.jsx).
// encuadre = qué parte de la foto se ve en la tarjeta; ancha = ocupa las dos columnas.
const APARTADOS = [
  { id: 'sistema', nombre: 'Sistema', foto: sistema, encuadre: '50% 30%', ancha: true },
  { id: 'gym', nombre: 'Gym', foto: gym, encuadre: '50% 45%' },
  { id: 'anime', nombre: 'Anime', foto: anime, encuadre: '70% 40%' },
  { id: 'links', nombre: 'Links', foto: links, encuadre: '50% 40%' },
  { id: 'musica', nombre: 'Música', foto: musica, encuadre: '50% 25%' },
  { id: 'economia', nombre: 'Economía', foto: economia, encuadre: '40% 40%' },
  { id: 'calendario', nombre: 'Calendario', foto: calendario, encuadre: '50% 40%' },
  { id: 'ajustes', nombre: 'Ajustes', foto: ajustes, encuadre: '30% 75%', ancha: true },
];

export default function InicioPage() {
  const resumen = useLiveQuery(cargarResumen);
  // Misiones de agua y sueño: se crean solas la primera vez (también desde el Sistema)
  useEffect(() => {
    crearMisionesBase();
  }, []);
  const fecha = format(new Date(), "EEEE, d 'de' MMMM", { locale: es });
  const hoy = fecha.charAt(0).toUpperCase() + fecha.slice(1); // "Viernes, 18 de diciembre"

  return (
    <div className={styles.inicio}>
      <header className={styles.cabecera}>
        <p className={styles.fecha}>{hoy}</p>
        <h1 className={styles.titulo}>
          <span className={styles.kanji} aria-hidden="true">星</span> Hoshi
        </h1>
      </header>

      <nav className={styles.mosaico} aria-label="Apartados">
        {APARTADOS.map((a, i) => (
          <Link
            key={a.id}
            to={`/${a.id}`}
            data-module={a.id}
            className={`${styles.tarjeta} ${a.ancha ? styles.ancha : ''}`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <img className={styles.foto} src={a.foto} style={{ objectPosition: a.encuadre }} alt="" />
            <span className={styles.fundido} aria-hidden="true" />
            <span className={styles.texto}>
              <span className={styles.nombre}>{a.nombre}</span>
              <span className={styles.dato}>{resumen?.[a.id] ?? '\u00a0'}</span>
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
