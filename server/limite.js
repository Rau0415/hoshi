// Límite de peticiones por minuto. Es global (no por IP) porque Tailscale Serve hace que
// todas lleguen desde este mismo PC, y solo hay un usuario.
export function limitar(maximo) {
  let ventana = 0;
  let cuenta = 0;
  return (req, res, next) => {
    const minuto = Math.floor(Date.now() / 60_000);
    if (minuto !== ventana) {
      ventana = minuto;
      cuenta = 0;
    }
    if (++cuenta > maximo) return res.status(429).json({ error: 'demasiadas_peticiones' });
    next();
  };
}
