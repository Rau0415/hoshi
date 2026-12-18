// Rótulo de una ventana del Sistema: [!] + título, como "QUEST INFO" en Solo Leveling.
// Si recibe "ayuda", el icono es un botón que despliega una explicación de esa zona.
import { useId, useState } from 'react';
import sistema from '../sistema.module.css';

export default function Rotulo({ children, icono = '!', as: Etiqueta = 'h2', ayuda }) {
  const [abierta, setAbierta] = useState(false);
  const id = useId();

  return (
    <>
      <div className={sistema.rotulo}>
        {ayuda ? (
          <button
            type="button"
            className={`${sistema.rotuloIcono} ${sistema.brillo} ${sistema.rotuloBoton} ${abierta ? sistema.rotuloAbierto : ''}`}
            onClick={() => setAbierta(!abierta)}
            aria-expanded={abierta}
            aria-controls={id}
            aria-label={abierta ? 'Ocultar explicación' : 'Ver explicación'}
          >
            <span>{icono}</span>
          </button>
        ) : (
          <span className={`${sistema.rotuloIcono} ${sistema.brillo}`} aria-hidden="true">
            <span>{icono}</span>
          </span>
        )}
        <Etiqueta className={`${sistema.rotuloTexto} ${sistema.brillo}`}>{children}</Etiqueta>
      </div>

      {/* Explicación desplegable, como una ventana de información del Sistema */}
      {ayuda && abierta && (
        <div id={id} className={sistema.ayuda} role="note">
          {ayuda}
        </div>
      )}
    </>
  );
}
