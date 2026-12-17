# CLAUDE.md — Hoshi (PWA personal para iPhone)

> Nombre de la app: **Hoshi** (星, "estrella" en japonés). Úsalo en el manifest (`name` y `short_name`), en el título de la página y en la UI. El icono puede tener una estrella como motivo.

## 1. Qué es este proyecto

Una app personal con varios apartados (Gym, y más adelante otros como Economía, Pendientes, Hábitos…), pensada para usarse **en un iPhone** como **PWA** (web app instalada en la pantalla de inicio desde Safari).

- **Sin servidor y sin coste**: la app es 100 % frontend, alojada gratis en **GitHub Pages**.
- **Los datos se guardan en el propio iPhone** (IndexedDB). No salen del dispositivo.
- **Sin notificaciones push** (requerirían servidor). Todo ocurre dentro de la app.
- Uso **personal** de un solo usuario: no hay login ni cuentas.

## 2. Cómo debes trabajar (reglas para Claude Code)

1. **Trabaja por fases** (sección 7). Al terminar cada fase:
   - **Para**. No empieces la siguiente fase por tu cuenta.
   - Resume qué has hecho y qué archivos has creado o cambiado.
   - Explica **cómo probarlo** (en el PC y en el iPhone).
   - Espera a que el usuario diga que sigue.
2. **Explica lo que haces** de forma clara y breve: el usuario quiere entender y controlar su código, no solo tenerlo. Cuando introduzcas un concepto nuevo (service worker, IndexedDB, hooks…), explícalo en 2-3 frases.
3. **Cambios quirúrgicos**: toca solo lo necesario y **conserva los comentarios existentes**.
4. Cuando entregues un archivo que el usuario tenga que copiar o revisar, dalo **completo**, no fragmentos.
5. Comunícate **en español** y de forma concisa. Los comentarios del código, también en español.
6. Si algo de este documento es ambiguo o choca con una limitación técnica, **pregunta antes** de decidir por tu cuenta.
7. No añadas apartados nuevos ni funciones fuera de lo definido aquí sin preguntar.

## 3. Stack técnico

| Pieza | Elección | Motivo |
|---|---|---|
| Build | **Vite** | Rápido y simple |
| UI | **React** (JavaScript, sin TypeScript) | Componentes por apartado; curva suave |
| Rutas | **React Router** con **`HashRouter`** | Evita errores 404 al recargar en GitHub Pages |
| Datos | **IndexedDB** con **Dexie.js** (+ `dexie-react-hooks`) | Base de datos local en el iPhone, consultas sencillas |
| PWA | **vite-plugin-pwa** | Manifest + service worker (funciona sin conexión) |
| Gráficas | **Recharts** | Gráficas de progreso |
| Fechas | **date-fns** (locale `es`) | Calendario y formatos |
| Estilos | **CSS con variables** (CSS Modules por componente) | Control total del tema, sin dependencias extra |
| Fuentes | **@fontsource** (auto-alojadas) | Que funcionen sin conexión |
| Despliegue | **GitHub Pages** mediante **GitHub Actions** | Gratis; se publica solo al hacer push |

## 4. Requisitos generales

- **Idioma de la UI**: español. **Unidades**: kg. **La semana empieza en lunes**. Locale `es-ES`.
- **Mobile-first**, pensado para iPhone:
  - `viewport-fit=cover` y márgenes con `env(safe-area-inset-*)` (notch y barra inferior).
  - Metas de iOS: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`.
  - Botones grandes y fáciles de pulsar (mínimo 44×44 px).
- **Navegación**: barra inferior tipo app (tab bar) con un icono por apartado. Al principio solo está **Gym**; el resto se añadirá en fases futuras.
- **Persistencia**: pedir `navigator.storage.persist()` al iniciar para que iOS no borre los datos.
- **Arquitectura modular**: cada apartado en su carpeta, independiente de los demás.

### Estructura de carpetas orientativa

```
src/
  app/            # layout, router, tab bar, tema global
  db/             # instancia de Dexie y esquema (versionado)
  modules/
    gym/          # todo el apartado Gym (páginas, componentes, estilos, lógica)
  shared/         # componentes y utilidades comunes
  styles/         # variables CSS globales, fuentes, reset
```

## 5. Apartado Gym (el primero que se construye)

### 5.1 Funciones

1. **Calendario mensual**
   - Vista de mes (navegable hacia meses anteriores y siguientes).
   - Los días en los que hay un entreno registrado se **marcan automáticamente** en rojo, con el tipo en texto pequeño (Push, Pull, Legs, Upper, Lower).
   - Arriba: **días entrenados este mes** y **racha de semanas seguidas** con al menos un entreno.
   - Al tocar un día: se abre el entreno de ese día (o se crea si no existe).
2. **Registro del entreno del día**
   - Botón rápido "Entreno de hoy".
   - Se elige **un único tipo de entreno por día**: **Push** (pecho), **Pull** (espalda), **Legs** (pierna), **Upper** o **Lower**. Tocar el tipo elegido lo desmarca.
   - **No se registran ejercicios ni series** (decisión del usuario: no quiere ir ejercicio por ejercicio).
   - **Se guarda al momento** (no hay botón de "guardar").
   - Campo opcional de notas del entreno.
3. **Progreso** (estadísticas por tipo)
   - Cuántas veces se ha hecho cada tipo (en el mes y en total) y una gráfica del reparto, para ver si se descuida alguno.

**Fuera de alcance**: ejercicios y series, rutinas, temporizador de descanso, mantener la pantalla encendida y notificaciones.

### 5.2 Modelo de datos (Dexie)

```
workouts:  ++id, &date, type, notes, createdAt  // date 'YYYY-MM-DD', uno por día; type: push|pull|legs|upper|lower|null
settings:  key                                   // pares clave/valor (p. ej. imagen de cabecera)
exercises, sets                                  // de la versión 1; ya no se usan, se conservan por compatibilidad
```

- Un día marcado en el calendario es un `workout` que tiene `type`.
- Versiona el esquema de Dexie (`db.version(n)`) para poder ampliarlo sin perder datos.

### 5.3 Estilo del apartado Gym

Toque anime inspirado en el ambiente de un shōnen de magia y esfuerzo. El usuario aporta sus propias imágenes (en `src/modules/gym/assets/`) y se pueden usar directamente en la app:

- **Paleta**: negro y gris carbón de fondo, **rojo oscuro** como acento y **crema** para los textos y detalles.
- **Concepto "grimorio"**: el historial y el calendario con aspecto de libro antiguo: bordes ornamentales sutiles, textura ligera de papel en las tarjetas, y las páginas se van "llenando" con los entrenos.
- **Tipografía**: una display con fuerza para los títulos (p. ej. *Bebas Neue* u *Oswald*) y una legible para el texto (p. ej. *Inter*).
- **Microanimaciones**: un pequeño destello o pulso al marcar el tipo del día. Respeta `prefers-reduced-motion`.
- **Animación de logro**: una **página de manga** cuyas viñetas se dibujan una tras otra (recortes de las fotos del usuario, incluida la lente con **"LUCK: 1%"**, y una viñeta final con el logro). **Se cierra solo con una X**, nunca sola. El usuario pasará más fotos para añadir viñetas (lista `VINETAS` en `Celebracion.jsx`). Se lanza al marcar un día que no estaba entrenado si se consigue alguno de estos logros:
  - **Hito de entrenos totales**: 10, 25, 50, 75, 100 y luego cada 50.
  - **Semana de 4 días**: al llegar al cuarto día entrenado de una semana (lunes a domingo).
  - **Nueva mejor racha**: la racha más larga de semanas seguidas supera la anterior (desde 2 semanas).
- **Imagen de cabecera personalizable**: el usuario puede elegir una imagen de su galería para la cabecera del apartado. Redimensiónala antes de guardarla (máximo unos 1200 px de ancho) y guárdala como Blob en `settings`. Sin imagen elegida, se muestra la imagen por defecto del usuario (ver "Inspiración elegida por el usuario").

#### Inspiración elegida por el usuario
Imagen: `src/modules/gym/assets/cabecera.jpg`. **Es una imagen creada por el propio usuario**, así que se puede usar directamente en la app: es la **cabecera por defecto de Gym** (si el usuario elige otra de su galería, la sustituye) y la guía de estilo de todo el apartado.

- **Estilo manga en tinta**: contornos negros marcados, **tramas y rayado** (hatching) para las sombras, aspecto de viñeta de cómic en blanco y negro con el rojo como único color.
- **Paleta de la referencia**: blanco hueso/crema como "papel", negro tinta y **rojo carmesí** (pelo y ojos del personaje). Encaja con la paleta de arriba; el rojo puede ser algo más vivo en los detalles.
- **Estilo del personaje**: mirada intensa, gesto de "uno", actitud seria y desafiante. Además de mostrar la imagen, se puede reforzar con elementos gráficos (p. ej. un "1" grande, una lente o burbuja de cristal).
- **Lema**: **"LUCK: 1%"** (le gusta al usuario). Ya aparece en la propia imagen de cabecera (dentro de la lente), así que la cabecera se encuadra para que se vea.
- **Aplicado** (adelantado de la Fase 3): cabecera con la imagen, fondo con trama de puntos, viñetas con borde de tinta y sombra dura, contadores en "papel" crema, cartelas de narración para los subtítulos y efecto de "sello" con destello al marcar el tipo del día. Este estilo manga sustituye al concepto "grimorio". La cabecera se puede cambiar desde la galería (botón arriba a la derecha) y restaurar a la original.

### 5.4 Estilo general de la app

- Tema oscuro por defecto, moderno y limpio.
- Cada apartado tiene su propio color de acento (el de Gym es el rojo oscuro).
- Transiciones suaves entre pantallas. Nada recargado.

## 6. Copia de seguridad

Como los datos viven solo en el iPhone, la app tendrá una pantalla de **Ajustes** con:

- **Exportar**: descarga un `.json` con todos los datos (las imágenes en base64).
- **Importar**: restaura desde ese `.json` (pidiendo confirmación antes de sobrescribir).

## 7. Fases

> Termina cada fase, resume, explica cómo probarla y **espera la confirmación del usuario**.

### Fase 0 — Base del proyecto
- Crear el proyecto con Vite + React e instalar las dependencias del stack.
- Layout con la tab bar, el router (`HashRouter`) y el tema global (variables CSS y fuentes).
- Configurar la PWA (manifest con iconos provisionales, service worker, metas de iOS).
- Configurar Dexie con el esquema inicial.
- Inicializar Git y guiar al usuario para crear el repositorio en GitHub y desplegarlo en **GitHub Pages con GitHub Actions** (configurar `base` en Vite).
- **Prueba**: abrir la URL en Safari del iPhone → *Compartir → Añadir a pantalla de inicio* → la app se abre a pantalla completa.

### Fase 1 — Gym: calendario y registro
- Calendario mensual con los días entrenados marcados, días del mes y racha semanal.
- Pantalla del entreno de un día: elegir el tipo (Push, Pull, Legs, Upper, Lower) y notas.

### Fase 2 — Gym: progreso
- Pantalla de progreso con estadísticas por tipo: veces por tipo (mes y total) y gráfica del reparto.

### Fase 3 — Gym: estilo
- Aplicar la estética de la sección 5.3 (paleta, grimorio, tipografía, microanimaciones).
- Cabecera con imagen personalizable.

### Fase 4 — Ajustes y copia de seguridad
- Pantalla de Ajustes con exportar e importar en JSON.

### Fases futuras
- Nuevos apartados (Economía, Pendientes, Hábitos, Noticias…). **Se definirán con el usuario antes de construirlos**; no los empieces sin una especificación.
