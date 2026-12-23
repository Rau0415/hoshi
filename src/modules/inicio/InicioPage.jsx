// Inicio: pantalla de entrada de Hoshi. Un mosaico con una tarjeta por apartado,
// con la foto de su cabecera y un dato vivo. Sustituye a la barra inferior.
// La versión anterior (mosaico sin cabecera animada ni edición) está en la etiqueta
// de Git `inicio-mosaico-v1`, por si se quiere volver a ella.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { APARTADOS, ordenar } from './apartados.js';
import { cargarCazador, cargarResumen, cargarDisposicion, guardarDisposicion } from './datos.js';
import { crearMisionesBase } from '../sistema/data.js';
import { cargarSuscripcionesIniciales } from '../economia/data.js';
import Racha from '../sistema/components/Racha.jsx';
import IndicadorSync from './IndicadorSync.jsx';
import LogoHoshi, { letras } from '../../shared/LogoHoshi.jsx';
import usePC from '../../shared/usePC.js';
import styles from './InicioPage.module.css';

// Memoria de Inicio mientras la app está abierta: al volver de un apartado se vuelve a la
// misma altura, sin repetir la animación de entrada ni parpadear mientras cargan los datos
const memoria = { scroll: 0, visto: false, resumen: undefined, disposicion: undefined, cazador: undefined };

export default function InicioPage() {
  // Mientras llegan los datos se usan los de la última vez (así no parpadea al volver)
  const resumen = useLiveQuery(cargarResumen, [], memoria.resumen);
  const disposicion = useLiveQuery(cargarDisposicion, [], memoria.disposicion);
  const cazador = useLiveQuery(cargarCazador, [], memoria.cazador);
  memoria.resumen = resumen;
  memoria.cazador = cazador;
  memoria.disposicion = disposicion;
  // La animación de entrada de las tarjetas, solo la primera vez que se abre Inicio
  const [conEntrada] = useState(() => !memoria.visto);
  const [editando, setEditando] = useState(false);
  const pc = usePC();
  // Arrastre en curso: qué tarjeta, dónde está el dedo y el orden provisional
  const [arrastre, setArrastre] = useState(null);
  const arrastreRef = useRef(null);
  arrastreRef.current = arrastre;

  // Misiones de agua y sueño: se crean solas la primera vez (también desde el Sistema)
  // y también las suscripciones del usuario (el total de Economía sale aquí)
  useEffect(() => {
    crearMisionesBase();
    cargarSuscripcionesIniciales();
  }, []);

  // Vuelve a la altura en la que estaba y la va apuntando mientras se hace scroll
  const recolocado = useRef(false);
  useLayoutEffect(() => {
    if (!disposicion || recolocado.current) return;
    recolocado.current = true;
    memoria.visto = true;
    window.scrollTo(0, memoria.scroll);
  }, [disposicion]);
  useEffect(() => {
    const apuntar = () => {
      memoria.scroll = window.scrollY;
    };
    window.addEventListener('scroll', apuntar, { passive: true });
    return () => window.removeEventListener('scroll', apuntar);
  }, []);

  // Mientras se arrastra, se sigue el dedo en toda la ventana (aunque salga de la tarjeta)
  const arrastrando = arrastre !== null;
  useEffect(() => {
    if (!arrastrando) return;
    function mover(e) {
      const a = arrastreRef.current;
      // ¿Sobre qué tarjeta está el dedo? (la "fantasma" no recibe el toque)
      const debajo = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tarjeta]');
      let orden = a.orden;
      const destino = debajo?.dataset.tarjeta;
      if (destino && destino !== a.id) {
        orden = orden.filter((id) => id !== a.id);
        orden.splice(orden.indexOf(destino) + (a.orden.indexOf(destino) > a.orden.indexOf(a.id) ? 1 : 0), 0, a.id);
      }
      setArrastre({ ...a, x: e.clientX, y: e.clientY, orden });
    }
    function soltar() {
      const a = arrastreRef.current;
      guardarDisposicion({ orden: a.orden });
      setArrastre(null);
    }
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    return () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
  }, [arrastrando]);

  const fecha = format(new Date(), "EEEE, d 'de' MMMM", { locale: es });
  const hoy = fecha.charAt(0).toUpperCase() + fecha.slice(1); // "Viernes, 18 de diciembre"

  if (!disposicion) return <div className={styles.inicio} />;
  const ocultos = new Set(disposicion.ocultos);
  // Tarjetas anchas: las que eligió el usuario o, si nunca lo cambió, las de serie
  const anchas = new Set(disposicion.anchas ?? APARTADOS.filter((a) => a.ancha).map((a) => a.id));
  const lista = ordenar(arrastre ? arrastre.orden : disposicion.orden);
  // Fuera del modo editar, los ocultos no se muestran
  const visibles = editando ? lista : lista.filter((a) => !ocultos.has(a.id));
  // Si queda un número impar de tarjetas pequeñas, la última se hace ancha para no dejar hueco
  const pequenas = visibles.filter((a) => !anchas.has(a.id));
  // (en el PC hay cuatro columnas: se ensanchan las últimas que hagan falta)
  const columnas = pc ? 4 : 2;
  const hueco = (columnas - ((visibles.length * 2 - pequenas.length) % columnas)) % columnas;
  const ensanchadas = new Set(!editando && hueco && hueco <= pequenas.length ? pequenas.slice(-hueco).map((a) => a.id) : []);

  /** Empieza a arrastrar una tarjeta (solo en modo editar). */
  function empezar(e, id) {
    if (e.button !== 0 || e.target.closest('button')) return;
    const caja = e.currentTarget.getBoundingClientRect();
    setArrastre({
      id,
      x: e.clientX,
      y: e.clientY,
      // Dónde se cogió la tarjeta, para que la fantasma no "salte" bajo el dedo
      offX: e.clientX - caja.left,
      offY: e.clientY - caja.top,
      w: caja.width,
      h: caja.height,
      orden: lista.map((a) => a.id),
    });
  }

  function alternarOculto(id) {
    const nuevos = new Set(ocultos);
    if (nuevos.has(id)) nuevos.delete(id);
    else nuevos.add(id);
    guardarDisposicion({ ocultos: [...nuevos] });
  }

  /** Cambia una tarjeta entre una columna y las dos. */
  function alternarAncho(id) {
    const nuevas = new Set(anchas);
    if (nuevas.has(id)) nuevas.delete(id);
    else nuevas.add(id);
    guardarDisposicion({ anchas: [...nuevas] });
  }

  const cogida = arrastre && APARTADOS.find((a) => a.id === arrastre.id);

  return (
    <div className={styles.inicio}>
      {/* Estrella fugaz de vez en cuando (solo decoración) */}
      <span className={styles.fugaz} aria-hidden="true" />

      <header className={styles.cabecera}>
        <div className={styles.lineaSuperior}>
          <p className={styles.fecha}>{hoy}<IndicadorSync /></p>
          <button
            type="button"
            className={`${styles.editar} ${editando ? styles.editarActivo : ''}`}
            onClick={() => setEditando((e) => !e)}
          >
            {editando ? 'Listo' : 'Editar'}
          </button>
        </div>
        <h1 className={styles.titulo}>
          <LogoHoshi className={styles.emblema} />
          <img className={styles.nombreApp} src={letras} alt="Hoshi" draggable="false" />
        </h1>
      </header>

      {editando && (
        <p className={styles.ayudaEditar}>Arrastra una tarjeta para moverla. El botón 1/2 cambia su ancho y el ojo la oculta.</p>
      )}

      <nav className={`${styles.mosaico} ${editando ? styles.editando : ''} ${conEntrada ? '' : styles.sinEntrada}`} aria-label="Apartados">
        {visibles.map((a, i) => {
          const oculto = ocultos.has(a.id);
          const contenido = (
            <>
              <img className={styles.foto} src={a.foto} style={{ objectPosition: a.encuadre }} alt="" draggable="false" />
              <span className={styles.fundido} aria-hidden="true" />
              <span className={styles.brillo} aria-hidden="true" style={{ animationDelay: `${450 + i * 90}ms` }} />
              <span className={styles.texto}>
                <span className={styles.nombre}>{a.nombre}</span>
                <span className={styles.dato}>{oculto ? 'Oculto' : (resumen?.[a.id] ?? '\u00a0')}</span>
              </span>
              {a.id === 'sistema' && cazador && !editando && (
                <span className={styles.cazador}>
                  <span className={styles.nivel}>Nv. {cazador.nivel}</span>
                  <Racha dias={cazador.racha} />
                </span>
              )}
            </>
          );
          const clases = [
            styles.tarjeta,
            anchas.has(a.id) || ensanchadas.has(a.id) ? styles.ancha : '',
            oculto ? styles.oculta : '',
            arrastre?.id === a.id ? styles.hueco : '',
          ].join(' ');
          const estilo = { animationDelay: `${i * 70}ms` };

          // En modo editar la tarjeta no navega: se arrastra
          if (editando) {
            return (
              <div
                key={a.id}
                data-module={a.id}
                data-tarjeta={a.id}
                className={clases}
                style={estilo}
                onPointerDown={(e) => empezar(e, a.id)}
              >
                {contenido}
                <button
                  type="button"
                  className={styles.anchoBtn}
                  aria-label={anchas.has(a.id) ? `${a.nombre}: ocupar una columna` : `${a.nombre}: ocupar dos columnas`}
                  aria-pressed={anchas.has(a.id)}
                  onClick={() => alternarAncho(a.id)}
                >
                  {anchas.has(a.id) ? '1' : '2'}
                </button>
                <button
                  type="button"
                  className={styles.ojo}
                  aria-label={oculto ? `Mostrar ${a.nombre}` : `Ocultar ${a.nombre}`}
                  aria-pressed={oculto}
                  onClick={() => alternarOculto(a.id)}
                >
                  {oculto ? '◌' : '◉'}
                </button>
              </div>
            );
          }
          return (
            <Link key={a.id} to={`/${a.id}`} data-module={a.id} className={clases} style={estilo}>
              {contenido}
            </Link>
          );
        })}
      </nav>

      {/* Copia de la tarjeta que sigue al dedo mientras se arrastra */}
      {cogida && (
        <div
          className={styles.fantasma}
          data-module={cogida.id}
          aria-hidden="true"
          style={{
            width: arrastre.w,
            height: arrastre.h,
            transform: `translate(${arrastre.x - arrastre.offX}px, ${arrastre.y - arrastre.offY}px) scale(1.05)`,
          }}
        >
          <img className={styles.foto} src={cogida.foto} style={{ objectPosition: cogida.encuadre }} alt="" />
          <span className={styles.fundido} />
          <span className={styles.texto}>
            <span className={styles.nombre}>{cogida.nombre}</span>
          </span>
        </div>
      )}
    </div>
  );
}
