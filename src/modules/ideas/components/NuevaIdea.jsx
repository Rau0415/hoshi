// Apuntar una idea al vuelo. Con `carpeta` va directa ahí; sin ella, se puede elegir
// (o dejarla en "Sin clasificar" y moverla después).
import { useState } from 'react';
import { crearIdea } from '../data.js';
import ideas from '../ideas.module.css';
import styles from './NuevaIdea.module.css';

export default function NuevaIdea({ carpeta, carpetas }) {
  const [texto, setTexto] = useState('');
  const [elegida, setElegida] = useState('');
  const [aviso, setAviso] = useState('');

  const guardar = async (e) => {
    e?.preventDefault();
    if (!texto.trim()) return;
    const destino = carpetas ? elegida || null : carpeta;
    await crearIdea(texto, destino);
    setTexto('');
    setAviso(`Apuntada en ${carpetas?.find((c) => c.syncId === destino)?.nombre ?? 'Sin clasificar'}.`);
  };

  return (
    <form className={`${ideas.panel} ${styles.nueva}`} onSubmit={guardar}>
      <textarea
        className={`${ideas.campo} ${styles.texto}`}
        value={texto}
        rows={3}
        onChange={(e) => {
          setTexto(e.target.value);
          setAviso('');
        }}
        // En el PC, Ctrl + Intro guarda sin soltar el teclado
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) guardar(e);
        }}
        placeholder="Suelta la idea. La primera línea será el título."
        aria-label="Nueva idea"
      />
      <div className={styles.fila}>
        {carpetas && (
          <select className={ideas.campo} value={elegida} onChange={(e) => setElegida(e.target.value)} aria-label="Carpeta">
            <option value="">Sin clasificar</option>
            {carpetas.map((c) => <option key={c.id} value={c.syncId}>{c.emoji} {c.nombre}</option>)}
          </select>
        )}
        <button className={ideas.boton} disabled={!texto.trim()}>Apuntar</button>
      </div>
      {carpetas && aviso && <p className={styles.aviso} role="status">{aviso}</p>}
    </form>
  );
}
