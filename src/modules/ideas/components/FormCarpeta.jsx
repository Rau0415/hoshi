// Crear una carpeta o cambiar su nombre, emoji y color
import { useState } from 'react';
import { COLORES, EMOJIS } from '../data.js';
import ideas from '../ideas.module.css';
import styles from './FormCarpeta.module.css';

export default function FormCarpeta({ carpeta, onGuardar, onCancelar, children }) {
  const [nombre, setNombre] = useState(carpeta?.nombre ?? '');
  const [emoji, setEmoji] = useState(carpeta?.emoji ?? EMOJIS[0]);
  const [color, setColor] = useState(carpeta?.color ?? COLORES[1].id);

  return (
    <form
      className={`${ideas.panel} ${styles.form}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (nombre.trim()) onGuardar({ nombre, emoji, color });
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
            style={{ '--spray': c.valor }}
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
