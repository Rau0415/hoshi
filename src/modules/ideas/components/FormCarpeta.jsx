// Crear una carpeta o cambiar su nombre, dibujo, emoji y color
import { useEffect, useRef, useState } from 'react';
import { COLORES, DIBUJOS, EMOJIS, dibujoLibre } from '../data.js';
import { redimensionarImagen } from '../../../shared/imagen.js';
import Dibujo from './Dibujo.jsx';
import ideas from '../ideas.module.css';
import styles from './FormCarpeta.module.css';

export default function FormCarpeta({ carpeta, onGuardar, onCancelar, children }) {
  const [nombre, setNombre] = useState(carpeta?.nombre ?? '');
  const [emoji, setEmoji] = useState(carpeta?.emoji ?? EMOJIS[0]);
  const [color, setColor] = useState(carpeta?.color ?? COLORES[1].id);
  const [dibujo, setDibujo] = useState(carpeta?.dibujo ?? null);
  const [foto, setFoto] = useState(carpeta?.foto ?? null);
  const [errorFoto, setErrorFoto] = useState(false);
  const archivo = useRef(null);

  // Una carpeta nueva empieza con el dibujo que menos se repite
  useEffect(() => {
    if (!carpeta) dibujoLibre().then((d) => setDibujo((actual) => actual ?? d));
  }, [carpeta]);

  async function elegirFoto(e) {
    const elegida = e.target.files?.[0];
    e.target.value = ''; // para poder elegir la misma otra vez
    if (!elegida) return;
    try {
      setFoto(await redimensionarImagen(elegida, 1000, 0.82));
      setErrorFoto(false);
    } catch {
      setErrorFoto(true);
    }
  }

  return (
    <form
      className={`${ideas.panel} ${styles.form}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!nombre.trim()) return;
        const cambios = { nombre, emoji, color, dibujo: dibujo ?? DIBUJOS[0] };
        if (foto !== (carpeta?.foto ?? null)) cambios.foto = foto;
        onGuardar(cambios);
      }}
    >
      <input
        className={ideas.campo}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre de la carpeta"
        aria-label="Nombre de la carpeta"
        maxLength={40}
        autoFocus={!carpeta}
      />

      <div className={styles.dibujos} role="group" aria-label="Dibujo">
        {DIBUJOS.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={!foto && dibujo === d}
            aria-label={`Dibujo ${i + 1}`}
            className={`${styles.dibujo} ${!foto && dibujo === d ? styles.elegido : ''}`}
            onClick={() => {
              setDibujo(d);
              setFoto(null);
            }}
          >
            <Dibujo dibujo={d} />
          </button>
        ))}
        <button
          type="button"
          aria-pressed={!!foto}
          className={`${styles.dibujo} ${styles.galeria} ${foto ? styles.elegido : ''}`}
          onClick={() => archivo.current.click()}
        >
          {foto && <Dibujo foto={foto} />}
          <span>{foto ? 'Cambiar' : 'Mi foto'}</span>
        </button>
      </div>
      <input ref={archivo} type="file" accept="image/*" hidden onChange={elegirFoto} />
      {errorFoto && <p className={styles.error} role="alert">No se ha podido leer esa imagen. Prueba con otra.</p>}

      <div className={styles.emojis} role="group" aria-label="Emoji">
        {EMOJIS.map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={emoji === x}
            className={`${styles.emoji} ${emoji === x ? styles.elegido : ''}`}
            onClick={() => setEmoji(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <label className={styles.otro}>
        Otro emoji
        <input className={ideas.campo} value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={8} />
      </label>

      <div className={styles.colores} role="group" aria-label="Color">
        {COLORES.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={color === c.id}
            aria-label={c.nombre}
            title={c.nombre}
            className={`${styles.color} ${color === c.id ? styles.elegido : ''}`}
            style={{ '--color': c.valor }}
            onClick={() => setColor(c.id)}
          />
        ))}
      </div>

      <div className={styles.fila}>
        <button type="button" className={ideas.secundario} onClick={onCancelar}>Cancelar</button>
        <button className={ideas.boton} disabled={!nombre.trim()}>{carpeta ? 'Guardar' : 'Crear carpeta'}</button>
      </div>
      {children}
    </form>
  );
}
