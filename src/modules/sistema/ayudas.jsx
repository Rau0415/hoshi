// Textos de ayuda de cada ventana del Sistema (se despliegan al tocar la "!").
// Los números salen de las constantes de data.js y marcas.js, así siempre coinciden.
import {
  PUNTOS_POR_NIVEL, RANGOS_RETO, SUENO_BIEN, SUENO_MIN, XP_DIA_COMPLETO, XP_GYM, XP_MISION, XP_MISION_SEMANAL,
  XP_SUENO_EXTRA,
} from './data.js';
import { XP_RANGO, XP_RECORD } from '../gym/marcas.js';

const retos = RANGOS_RETO.map((r) => `${r.nombre} ${r.xp}`).join(' · ');

export const AYUDA_ESTADO = (
  <>
    <p>Tu <strong>nivel</strong> sube al ganar experiencia (XP). La XP sale de:</p>
    <ul>
      <li><strong>Misiones:</strong> {XP_MISION} XP cada una y {XP_DIA_COMPLETO} más al completar todas las del día, multiplicado por la racha.</li>
      <li><strong>Gym:</strong> {XP_GYM} XP por día entrenado, {XP_RECORD} por cada marca batida y {XP_RANGO} por cada rango de tus músculos (D = {XP_RANGO} … S = {XP_RANGO * 5}).</li>
      <li><strong>Retos:</strong> según su dificultad ({retos}).</li>
    </ul>
    <p><strong>Rango de cazador</strong> según el nivel: E 1–9 · D 10–19 · C 20–34 · B 35–49 · A 50–74 · S 75+.</p>
    <p>Si pierdes XP (desmarcas algo o baja la marca de un músculo), puedes <strong>bajar de nivel</strong> y perder puntos de estadística.</p>
  </>
);

export const AYUDA_MISIONES = (
  <>
    <p>Tareas que te pones para <strong>cada día</strong>. Se reinician a medianoche.</p>
    <ul>
      <li>Cada misión hecha: <strong>{XP_MISION} XP</strong>. Hacerlas todas: <strong>{XP_DIA_COMPLETO} XP</strong> más.</li>
      <li><strong>Racha</strong> (llama azul): días seguidos completándolas todas. Cada día de racha suma <strong>+10 % de XP</strong>, hasta <strong>×2</strong>.</li>
      <li><strong>Dormir:</strong> apunta las horas con − y +. Desde <strong>{String(SUENO_MIN).replace('.', ',')} h</strong> cuenta como hecha y desde <strong>{SUENO_BIEN} h</strong> da <strong>{XP_SUENO_EXTRA} XP</strong> más.</li>
      <li><strong>Misiones con cantidad</strong> (como Dormir): apuntas lo que has hecho con − y +. Desde el <strong>mínimo</strong> cuenta como hecha y, si tiene <strong>ampliación</strong>, al llegar a ella da <strong>{XP_SUENO_EXTRA} XP</strong> más.</li>
      <li><strong>Penalización:</strong> si un día no las completas todas, al abrir la app te salta el aviso y la racha vuelve a 0. La XP ganada no se pierde.</li>
    </ul>
    <p>Puedes crearlas, modificarlas o borrarlas en «Editar misiones». Una misión nueva cuenta desde el día en que la creas.</p>
  </>
);

export const AYUDA_STATS = (
  <>
    <p>Tu ficha de cazador. Todas empiezan en <strong>10</strong> y cada nivel te da <strong>{PUNTOS_POR_NIVEL} puntos</strong> para repartir con el botón +.</p>
    <p>Son tu forma de decidir en qué te estás convirtiendo: no cambian la XP.</p>
    <p>Si <strong>bajas de nivel</strong>, se retiran primero los últimos puntos que repartiste.</p>
  </>
);

export const AYUDA_RETOS = (
  <>
    <p>Objetivos de <strong>una sola vez</strong> que te pones tú, como «Llegar a 10 dominadas».</p>
    <p>La <strong>dificultad</strong> decide la XP: {retos}.</p>
    <p>Márcalos cuando los consigas. Si los desmarcas o los borras, se resta su XP.</p>
  </>
);

export const AYUDA_SEMANALES = (
  <>
    <p>Misiones que haces <strong>una vez por semana</strong>, el día que quieras, de lunes a domingo (p. ej. algo que solo puedes hacer el fin de semana).</p>
    <ul>
      <li>Cada una da <strong>{XP_MISION_SEMANAL} XP</strong> el día que la marcas (con el multiplicador de la racha de ese día).</li>
      <li>Cuentan para la <strong>racha</strong> el domingo: si al acabar la semana queda alguna sin hacer, ese domingo no cuenta como completo, la racha vuelve a 0 y te salta la penalización.</li>
      <li>El lunes empiezan de nuevo.</li>
    </ul>
  </>
);

export const AYUDA_NUEVA_MISION = (
  <>
    <p>El <strong>objetivo</strong> es opcional y solo se muestra como meta (p. ej. «100» sale como [0/100]).</p>
    <p>Una misión <strong>para marcar</strong> se marca entera cuando la cumples.</p>
    <p>Una misión <strong>con cantidad</strong> se lleva con − y +, como Dormir: el <strong>mínimo</strong> es lo que tienes que llegar a hacer para que cuente (y no rompa la racha); la <strong>ampliación</strong>, opcional, es una meta mayor que da {XP_SUENO_EXTRA} XP extra. «Cada − / +» es cuánto suma cada toque (p. ej. 0,5).</p>
  </>
);

export const AYUDA_NUEVO_RETO = (
  <>
    <p>Elige una dificultad acorde al esfuerzo: un reto <strong>S</strong> debería costarte meses.</p>
    <p>XP por dificultad: {retos}.</p>
  </>
);

export const AYUDA_LOGROS = (
  <>
    <p>Cada medalla es un nivel. Se consiguen solas al usar Hoshi y <strong>no dan XP</strong>: son tu colección.</p>
    <p>Se calculan con tus datos: si borras lo que dio un logro, deja de contar.</p>
    <p><strong>Músculos en rango S</strong> usa tu récord, y <strong>Rango de cazador</strong>, tu nivel actual.</p>
  </>
);
