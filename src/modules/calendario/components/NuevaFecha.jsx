// Formulario para apuntar un evento (o cita) o un cumpleaños en un día
import { useState } from 'react';
import { anadirCumple, anadirEvento } from '../data.js';
import calendario from '../calendario.module.css';
import styles from './NuevaFecha.module.css';

export default function NuevaFecha({ fechaInicial, onHecho }) {
  const [tipo, setTipo] = useState('evento');
  const [texto, setTexto] = useState('');
  const [fecha, setFecha] = useState(fechaInicial);
  const [hora, setHora] = useState('');
  const [nota, setNota] = useState('');
  const [sinAnio, setSinAnio] = useState(false);

  const guardar = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    if (tipo === 'evento') await anadirEvento(texto, fecha, hora, nota);
    else await anadirCumple(texto, fecha, !sinAnio);
    // Un cumpleaños se enseña en el año actual, no en el de nacimiento
    onHecho(tipo === 'cumple' ? `${new Date().getFullYear()}${fecha.slice(4)}` : fecha);
  };

  return (
    <form className={`${calendario.panel} ${styles.form}`} onSubmit={guardar}>
      <div className={styles.tipos} role="radiogroup" aria-label="Qué quieres apuntar">
        {[['evento', '📌 Evento'], ['cumple', '🎂 Cumpleaños']].map(([id, nombre]) => (
          <button key={id} type="button" role="radio" aria-checked={tipo === id}
            className={`${styles.tipo} ${tipo === id ? styles.elegido : ''}`} onClick={() => setTipo(id)}>
            {nombre}
          </button>
        ))}
      </div>

      <input className={calendario.campo} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus
        placeholder={tipo === 'evento' ? 'Qué es (p. ej. Dentista)' : 'De quién'} aria-label={tipo === 'evento' ? 'Título' : 'Nombre'} />

      <div className={styles.fila}>
        <input className={calendario.campo} type="date" value={fecha}
          onChange={(e) => e.target.value && setFecha(e.target.value)} aria-label="Fecha" />
        {tipo === 'evento' && (
          <input className={`${calendario.campo} ${styles.hora}`} type="time" value={hora}
            onChange={(e) => setHora(e.target.value)} aria-label="Hora (opcional)" />
        )}
      </div>

      {tipo === 'evento' ? (
        <input className={calendario.campo} value={nota} onChange={(e) => setNota(e.target.value)}
          placeholder="Nota (opcional)" aria-label="Nota" />
      ) : (
        <label className={styles.casilla}>
          <input type="checkbox" checked={sinAnio} onChange={(e) => setSinAnio(e.target.checked)} />
          No sé el año (sin edad)
        </label>
      )}

      <div className={styles.botones}>
        <button type="button" className={calendario.secundario} onClick={() => onHecho(null)}>Cancelar</button>
        <button className={calendario.boton} disabled={!texto.trim()}>Guardar</button>
      </div>
    </form>
  );
}
