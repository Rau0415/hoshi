// Atajos para usar Hoshi con teclado en el PC
import { useEffect, useRef } from 'react';

/** ¿La tecla es para otra cosa? (se está escribiendo, es un atajo del navegador o hay una ventana abierta) */
export function teclaOcupada(e) {
  return (
    e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey ||
    !!e.target.closest?.('input, textarea, select, [contenteditable]') ||
    !!document.querySelector('[role="dialog"], [role="alertdialog"]')
  );
}

/** Flechas ← y → para pasar de mes: llama a `cambiar` con -1 o 1. */
export function useFlechas(cambiar) {
  const ref = useRef(cambiar);
  ref.current = cambiar;
  useEffect(() => {
    const alPulsar = (e) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || teclaOcupada(e)) return;
      ref.current(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, []);
}

/** Ctrl + V en cualquier parte de la pantalla: llama a `alPegar` con el texto copiado. */
export function usePegar(alPegar) {
  const ref = useRef(alPegar);
  ref.current = alPegar;
  useEffect(() => {
    const pegado = (e) => {
      // En un campo de texto se pega como siempre
      if (e.target.closest?.('input, textarea')) return;
      const texto = e.clipboardData?.getData('text').trim();
      if (texto) ref.current(texto);
    };
    document.addEventListener('paste', pegado);
    return () => document.removeEventListener('paste', pegado);
  }, []);
}
