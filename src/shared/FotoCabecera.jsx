// Foto de la cabecera de un apartado. En el PC (1000 px o más) puede ser otra, horizontal,
// que ocupa todo el ancho; el navegador solo descarga la que toca (<picture> elige).
//   movil / pc: las fotos (sin `pc`, la misma en los dos)
//   encuadre / encuadrePC: qué parte se ve al recortarla (object-position)
export default function FotoCabecera({ movil, pc, encuadre, encuadrePC = '50% 40%', className }) {
  return (
    <picture data-foto style={{ '--encuadre-pc': encuadrePC }}>
      {pc && <source media="(min-width: 1000px)" srcSet={pc} />}
      <img className={className} src={movil} style={encuadre && { objectPosition: encuadre }} alt="" />
    </picture>
  );
}
