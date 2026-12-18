// Formulario para apuntar un evento (o cita) o un cumpleaños en un día
import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { anadirCumple, anadirEvento, EMOJIS_EVENTO } from '../data.js';
import calendario from '../calendario.module.css';
import styles from './NuevaFecha.module.css';

export default function NuevaFecha({ fechaInicial, onHecho }) {
  const [tipo, setTipo] = useState('evento');
  const [texto, setTexto] = useState('');
  const [fecha, setFecha] = useState(fechaInicial);
  const [hora, setHora] = useState('');
  const [nota, setNota] = useState('');
  const [anio, setAnio] = useState(''); // año de nacimiento (opcional)
  const [emoji, setEmoji] = useState(EMOJIS_EVENTO[0]);

  // Si con el formulario abierto se toca otro día del calendario, se apunta en ese día
  useEffect(() => {
    setFecha(fechaInicial);
  }, [fechaInicial]);

  // Edad que cumple este año, si el año de nacimiento es válido
  const anioNum = Number(anio);
  const anioValido = anio.length === 4 && anioNum >= 1900 && anioNum <= new Date().getFullYear();
  const edad = anioValido ? new Date().getFullYear() - anioNum : null;

  const guardar = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    if (tipo === 'evento') await anadirEvento(texto, fecha, hora, nota, emoji);
    else await anadirCumple(texto, fecha, anioValido ? anioNum : null);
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
        {tipo === 'evento' ? (
          <input className={calendario.campo} type="date" value={fecha}
            onChange={(e) => e.target.value && setFecha(e.target.value)} aria-label="Fecha" />
        ) : (
          // En un cumpleaños solo cuentan el día y el mes; el año va aparte
          <span className={`${calendario.campo} ${styles.diaCumple}`}>
            🎂 {format(parseISO(fecha), "d 'de' MMMM", { locale: es })}
          </span>
        )}
        {tipo === 'evento' && (
          <input className={`${calendario.campo} ${styles.hora}`} type="time" value={hora}
            onChange={(e) => setHora(e.target.value)} aria-label="Hora (opcional)" />
        )}
      </div>

      {tipo === 'evento' && (
        <div className={styles.emojis} role="radiogroup" aria-label="Emoji del evento">
          {EMOJIS_EVENTO.map((e) => (
            <button key={e} type="button" role="radio" aria-checked={emoji === e} aria-label={e}
              className={`${styles.emoji} ${emoji === e ? styles.emojiElegido : ''}`} onClick={() => setEmoji(e)}>
              {e}
            </button>
          ))}
          {/* Otro cualquiera, con el teclado de emojis del iPhone */}
          <input
            className={`${styles.emoji} ${styles.emojiLibre} ${!EMOJIS_EVENTO.includes(emoji) ? styles.emojiElegido : ''}`}
            value={EMOJIS_EVENTO.includes(emoji) ? '' : emoji}
            onChange={(e) => {
              // Se queda con el último emoji escrito (un emoji puede ocupar varios caracteres)
              const partes = [...new Intl.Segmenter().segment(e.target.value.trim())].map((s) => s.segment);
              setEmoji(partes.at(-1) || EMOJIS_EVENTO[0]);
            }}
            placeholder="Otro"
            aria-label="Otro emoji"
          />
        </div>
      )}

      {tipo === 'evento' ? (
        <input className={calendario.campo} value={nota} onChange={(e) => setNota(e.target.value)}
          placeholder="Nota (opcional)" aria-label="Nota" />
      ) : (
        <>
          <input className={calendario.campo} inputMode="numeric" maxLength={4} value={anio}
            onChange={(e) => setAnio(e.target.value.replace(/\D/g, ''))}
            placeholder="Año de nacimiento (opcional)" aria-label="Año de nacimiento" />
          <p className={styles.edad}>
            {edad !== null ? `Este año cumple ${edad} años.` : 'Sin año no se muestra la edad.'}
            {' '}Toca otro día del calendario para cambiar la fecha.
          </p>
        </>
      )}

      <div className={styles.botones}>
        <button type="button" className={calendario.secundario} onClick={() => onHecho(null)}>Cancelar</button>
        <button className={calendario.boton} disabled={!texto.trim()}>Guardar</button>
      </div>
    </form>
  );
}
