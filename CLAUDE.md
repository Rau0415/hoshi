# CLAUDE.md — Hoshi (PWA personal para iPhone)

> Nombre de la app: **Hoshi** (星, "estrella" en japonés). Úsalo en el manifest (`name` y `short_name`), en el título de la página y en la UI. **Logo** (piezas del usuario, 2026-12-24; `shared/LogoHoshi.jsx` y `shared/assets/logo-*.webp`): un zorro celeste con alas volando dentro de un aro de runas, y las letras HOSHI. Hay una cuarta pieza sin usar, una estrella con el 星. **Icono**: el zorro solo, sobre el cielo nocturno, en `public/icon.png` (antes, Senku); los tamaños se generan con `npm run icons`.

## 1. Qué es este proyecto

Una app personal con varios apartados (Gym, y más adelante otros como Economía, Pendientes, Hábitos…), pensada para usarse **en un iPhone** como **PWA** (web app instalada en la pantalla de inicio desde Safari).

- **Sin coste**: la app es 100 % frontend, alojada gratis en **GitHub Pages**. No necesita servidor para funcionar; opcionalmente se sincroniza con **Hoshi Server**, en el PC del usuario (sección 15).
- **Los datos se guardan en cada dispositivo** (IndexedDB) y, si se vincula, también en el PC del usuario. Nunca en GitHub ni en servicios ajenos.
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
| Fuentes | **@fontsource** (auto-alojadas): Bebas Neue 400 e Inter 400, 600 y 700 | Que funcionen sin conexión |
| Despliegue | **GitHub Pages** mediante **GitHub Actions** | Gratis; se publica solo al hacer push, si pasan las pruebas |
| Pruebas | **node:test** (incluido en Node) + `fake-indexeddb` (solo desarrollo) | Comprueban las cuentas y la sincronización |

- **Carga diferida**: cada apartado se carga con `lazy()` en `App.jsx` (con `Suspense` en `Layout.jsx`), para que la app arranque descargando solo lo necesario.

### Pruebas automáticas (2026-12-23)
- **`npm test`** (carpeta `tests/`, unos 6 segundos) ejecuta el código real con una base de datos en memoria: `sistema.test.js` (XP, niveles, rachas, penalización, logros), `apartados.test.js` (Gym, cobros, Anime, resumen semanal) y `sync.test.js` (Hoshi Server de verdad, en otro puerto y con datos temporales, y dos dispositivos simulados). **Nunca toca los datos del usuario.** Necesita `npm install` también en `server/`.
- GitHub Actions las pasa antes de publicar: **si falla una, no se publica** y la web se queda como estaba.
- Al cambiar una regla (XP, rachas, cobros, sincronización), actualizar su prueba; los números esperados salen de este documento.

## 4. Requisitos generales

- **Idioma de la UI**: español. **Unidades**: kg. **La semana empieza en lunes**. Locale `es-ES`.
- **Mobile-first**, pensado para iPhone:
  - `viewport-fit=cover` y márgenes con `env(safe-area-inset-*)` (notch y barra inferior).
  - Metas de iOS: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`.
  - Botones grandes y fáciles de pulsar (mínimo 44×44 px). Si uno se ve más pequeño, su zona táctil se amplía con `::after`.
  - Botones y enlaces sin espera de doble toque ni selección de texto al mantenerlos pulsados, y la página no se mueve con una ventana abierta (`global.css`).
- **Navegación** (cambiada en la Fase 9, decisión del usuario): **sin barra inferior**. La app abre en **Inicio**, un mosaico con una tarjeta por apartado; cada apartado tiene arriba a la izquierda un **botón de estrella (☆)** para volver a Inicio (sección 12).
- **Persistencia**: pedir `navigator.storage.persist()` al iniciar para que iOS no borre los datos.
- **Arquitectura modular**: cada apartado en su carpeta, independiente de los demás.

### Estructura de carpetas orientativa

```
src/
  app/            # layout, router, tema global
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
   - **Mapa del cuerpo** (librería `react-body-highlighter`, MIT; inspirado en la ventana de "Equipo" de Solo Leveling): siluetas de frente y de espaldas donde cada músculo toma el color del **rango (E → S, mismos colores que el Sistema)** de su ejercicio clave. Tocar un músculo o su casilla abre la ficha del ejercicio.
4. **Marcas personales** (`marcas.js`, pantalla `/gym/marca/:id`): un ejercicio clave por músculo con un **objetivo a largo plazo** (editable desde la app). Se apunta el **peso máximo** (aunque sea a 1 repetición) o, en dominadas y abdominales, las repeticiones seguidas. Hay historial y se puede borrar una marca.

   | Músculo | Ejercicio | Objetivo inicial |
   |---|---|---|
   | Pecho | Press banca | 100 kg (dato del usuario) |
   | Espalda | Dominadas | 20 reps (dato del usuario) |
   | Bíceps | Curl con mancuerna | 25 kg por mano |
   | Tríceps | Cable pushdown | 60 kg |
   | Pierna | Hack squat | 180 kg (discos, sin el carro) |
   | Abdomen | Abdominales | 100 seguidas |

   - **Rango** según el % del objetivo que marca la **última marca** (la fuerza actual, no el récord): E desde 0 · D 30 % · C 50 % · B 65 % · A 80 % · S 100 %. Si se apunta menos que antes, el rango baja y se pierde su XP. El récord se guarda aparte.
   - Gemelos, cuádriceps, glúteos, femorales y aductores van con la pierna (hack squat).
   - **Subir de rango** un músculo lanza el **"sello de rango"** (`SelloRango.jsx`): silueta en tinta con el músculo en el color del rango nuevo, líneas de acción y la letra cayendo como un sello. **Batir una marca** sin subir de rango lanza la página de manga "LUCK: 1%". Ambas dan XP en el Sistema.

**Fuera de alcance**: registrar todos los ejercicios y series (solo las marcas de los seis ejercicios clave), rutinas, temporizador de descanso, mantener la pantalla encendida y notificaciones.

### 5.2 Modelo de datos (Dexie)

```
workouts:  ++id, &date, type, notes, createdAt  // date 'YYYY-MM-DD', uno por día; type: push|pull|legs|upper|lower|null
marcas:    ++id, ejercicio, fecha                // db.version(5): valor (kg o reps), createdAt
settings:  key                                   // pares clave/valor (imagen de cabecera, 'gym.objetivos'…)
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
- **Animación de logro**: una **página de manga** cuyas viñetas se dibujan una tras otra (recortes de las fotos del usuario, incluida la lente con **"LUCK: 1%"**, y una viñeta final con el logro). **Se cierra solo con una X**, nunca sola. Las viñetas están en la lista `VINETAS` de `Celebracion.jsx` (no se ampliarán: decisión del usuario). Se lanza al marcar un día que no estaba entrenado si se consigue alguno de estos logros:
  - **Hito de entrenos totales**: 10, 25, 50, 75, 100 y luego cada 50.
  - **Semana de 4 días**: al llegar al cuarto día entrenado de una semana (lunes a domingo).
  - **Nueva mejor racha**: la racha más larga de semanas seguidas supera la anterior (desde 2 semanas).
- **Imagen de cabecera personalizable**: el usuario puede elegir una imagen de su galería para la cabecera del apartado. Redimensiónala antes de guardarla (máximo unos 1200 px de ancho) y guárdala como Blob en `settings`. Sin imagen elegida, se muestra la imagen por defecto del usuario (ver "Inspiración elegida por el usuario").

- **Una escena por pantalla, solo en el iPhone** (`Escena.jsx`; fotos del usuario, casi todas de Blue Lock): `isagi-kaiser.jpg` en Progreso, `goal.jpg` en las marcas y `disciplina.jpg` en el entreno del día. En el **PC** no le convencieron (2026-12-24): la principal usa `banner-ojos.jpg` (la mirada roja panorámica de la animación de logro) y las interiores, `banner-mirada.jpg` (los ojos de su imagen "LUCK: 1%"). Si elige una foto de su galería, sale en los dos.

#### Inspiración elegida por el usuario
Imagen: `src/modules/gym/assets/cabecera.jpg`. **Es una imagen creada por el propio usuario**, así que se puede usar directamente en la app: es la **cabecera por defecto de Gym** (si el usuario elige otra de su galería, la sustituye) y la guía de estilo de todo el apartado.

- **Estilo manga en tinta**: contornos negros marcados, **tramas y rayado** (hatching) para las sombras, aspecto de viñeta de cómic en blanco y negro con el rojo como único color.
- **Paleta de la referencia**: blanco hueso/crema como "papel", negro tinta y **rojo carmesí** (pelo y ojos del personaje). Encaja con la paleta de arriba; el rojo puede ser algo más vivo en los detalles.
- **Estilo del personaje**: mirada intensa, gesto de "uno", actitud seria y desafiante. Además de mostrar la imagen, se puede reforzar con elementos gráficos (p. ej. un "1" grande, una lente o burbuja de cristal).
- **Lema**: **"LUCK: 1%"** (le gusta al usuario). Ya aparece en la propia imagen de cabecera (dentro de la lente), así que la cabecera se encuadra para que se vea.
- **Aplicado** (adelantado de la Fase 3): cabecera con la imagen, fondo con trama de puntos, viñetas con borde de tinta, contadores en "papel" crema, cartelas de narración para los subtítulos y efecto de "sello" con destello al marcar el tipo del día. Este estilo manga sustituye al concepto "grimorio". La cabecera se puede cambiar desde la galería (botón arriba a la derecha) y restaurar a la original.

### 5.4 Estilo general de la app

- Tema oscuro por defecto, moderno y limpio.
- Cada apartado tiene su propio color de acento (el de Gym es el rojo oscuro).
- Transiciones suaves entre pantallas. Nada recargado.
- **Base común "Tecla"** (decisión del usuario, 2026-12-23): los botones, paneles y campos de todos los apartados comparten forma, tamaño, letra y respuesta al pulsar, y cada uno pone su toque (color, borde y textura). Está en `src/styles/base.css`: las clases `tecla`, `tecla-suave`, `lamina` y `hueco-texto` se usan desde el CSS de cada apartado con `composes: … from global`, y el toque son variables por `data-module`. No incluye las cartas de Links, las celebraciones, las ventanas emergentes, las cabeceras ni las tarjetas de Inicio. La versión anterior está en la etiqueta de Git **`antes-base-comun`**. El detalle del diseño, en `DESIGN.md`.
- **Pestañas y filtros** (2026-12-23): misma base, también en `base.css`. `carril` + `carril-opcion` para dos o tres opciones que se excluyen, `filtro-ficha` cuando hay muchas, y `opcion-elegida` para la activa. La versión anterior, ya con Tecla, está en la etiqueta **`antes-pestanas`**.

## 6. Copia de seguridad

Como los datos viven solo en el iPhone, la app tendrá una pantalla de **Ajustes** con:

- **Exportar**: descarga un `.json` con todos los datos (las imágenes en base64).
- **Importar**: restaura desde ese `.json` (pidiendo confirmación antes de sobrescribir).

### Estilo de Ajustes (Dr. Stone)
- El usuario quiere **un anime/personaje distinto para cada apartado** (Gym: su imagen "LUCK: 1%"; Anime: Lucy; Ajustes: Senku).
- **"Laboratorio de Senku"**: fondo verde pizarra (`--pizarra`), textos en blanco tiza (`--tiza`), bordes de tiza discontinuos y acento **verde lima** de la petrificación (`--accent-ajustes`). Lema: **"10 000 millones por ciento"**.
- Fotos en `src/modules/ajustes/assets/`: `senku-pizarra.jpg` (cabecera, Senku ante las fórmulas) y `senku-piedra.jpg` (tarjeta **"Revivir datos"** para importar: restaurar = despetrificar).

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
- Pantalla de Ajustes con exportar e importar en JSON. El resumen cuenta entrenos, marcas, misiones, animes, links, canciones, gastos, suscripciones, fechas e ideas (`contarDatos` en `backup.js`).

### Fase 5 — Anime (ver sección 8)
- **Esperar** a que el usuario pase las fotos de ambiente y su lista de animes antes de empezar.
- Pestaña Anime, lista con estados, búsqueda en AniList, progreso por episodios, próximo episodio y enlace a Crunchyroll.
- Registrar la lista de animes del usuario.

### Fase 6 — Sistema (ver sección 9) ✅
- Pestaña Sistema: estado del cazador (nivel, rango, XP, stats), misiones diarias, retos y penalización.

### Fase 7 — Links (ver sección 10)
- Apartado para guardar enlaces y verlos más tarde, con las cartas de Greed Island (Hunter x Hunter).

### Fase 8 — Música (ver sección 11)
- Apartado para guardar canciones y playlists, con el ambiente de Reze (Chainsaw Man).

### Fase 9 — Inicio y misión de sueño (ver secciones 12 y 9)
- Pantalla de Inicio con todos los apartados, quitar la tab bar y botón ☆ en cada apartado.
- Misiones diarias de agua y sueño.

### Fase 10 — Economía (ver sección 13)
- Gastos con presupuesto mensual y gráfica por categoría, y suscripciones. Ambiente de Tensei Slime. **Esperar las fotos del usuario.**

### Fase 11 — Calendario (ver sección 14)
- Cumpleaños, citas, renovaciones de suscripciones, entrenos y estrenos de anime. Ambiente de Frieren. **Esperar las fotos del usuario.**

### Fase 18 — Ideas (ver sección 17) ✅
- Construida el 2026-12-23. La versión anterior está en la etiqueta de Git **`antes-ideas`**.

### Fases 12 a 17 — Hoshi Server (ver sección 15) ✅
- Construidas de una vez por decisión del usuario (2026-12-22). La versión anterior está en la etiqueta de Git **`antes-hoshi-server`**.

### Fases futuras
- Nuevos apartados (Economía, Pendientes, Hábitos, Noticias…). **Se definirán con el usuario antes de construirlos**; no los empieces sin una especificación.

## 8. Apartado Anime (definido el 2026-12-18, construido en la Fase 5)

### 8.1 Funciones
- **Mi lista**: los animes que sigue el usuario, con portada, título y progreso ("Ep. 7 / 12").
  - **Estados**: Viendo, **Al día** (vista hasta lo emitido, esperando capítulos), Pendiente, Terminado, Abandonado (filtro por estado).
  - **Una ficha por serie**, enlazada a su temporada más reciente (aunque aún no se haya estrenado), para que el próximo episodio y Crunchyroll apunten a lo último.
  - Botón **"+1 episodio"** para avanzar el progreso; al llegar al último de una serie finalizada pasa a Terminado, y al alcanzar lo emitido de una en emisión pasa a Al día.
  - Al marcar **Terminado** o **Al día** de golpe, el progreso salta y la ficha pregunta si los episodios **se acaban de ver**: solo con un sí cuentan hoy en el resumen semanal (`contarVistosHoy`).
  - Las series Al día con un episodio nuevo emitido salen arriba en **"Episodios por ver"**.
  - **Temporada nueva automática**: al actualizar desde AniList, si una serie Terminada o Al día tiene vista entera su temporada (ya emitida) y aparece la siguiente (relación `SEQUEL`, solo formatos de serie; si en medio hay una película o especial se salta), la ficha pasa a esa temporada con progreso 0: **Al día** si está anunciada o en emisión, **Pendiente** si ya terminó de emitirse aunque sea de hace años (p. ej. Naruto → Shippuden; decisión del usuario). Se conservan título, nota y enlace de Crunchyroll si la nueva no lo trae.
  - Nota opcional por anime.
- **Añadir anime**: buscador que consulta **AniList** y rellena solo título, portada, número de episodios y estado de emisión.
- **Próximo episodio**: para series en emisión, mostrar cuándo sale el siguiente ("Ep. 12 en 2 días"). Se actualiza al abrir el apartado si hay conexión. Sin notificaciones push.
- **"Ver en Crunchyroll"**: botón que abre la serie en Crunchyroll (en el iPhone abre la app). El enlace viene de los `externalLinks` de AniList (`site: "Crunchyroll"`).
- **Sin conexión**: la lista y el progreso funcionan siempre; buscar y actualizar emisiones necesita internet.

### 8.2 Integración con AniList (comprobado el 2026-12-18)
- API GraphQL pública: `POST https://graphql.anilist.co`, sin cuenta ni clave. Permite CORS (`Access-Control-Allow-Origin: *`).
- Campos útiles de `Media`: `id`, `title { romaji english }`, `episodes`, `status`, `coverImage { large }`, `nextAiringEpisode { episode airingAt }`, `externalLinks { site url }`.
- Límite de peticiones (~30-90 por minuto): agrupar las actualizaciones en una sola consulta (`id_in`) y no refrescar más de una vez cada pocas horas.
- Las portadas (CDN de AniList) permiten CORS: **descargarlas y guardarlas como Blob** para que se vean sin conexión.
- **No** se conecta con la cuenta de Crunchyroll: no tiene API pública y las no oficiales piden la contraseña. El progreso lo apunta el usuario en Hoshi.

### 8.3 Modelo de datos (Dexie, nueva versión del esquema)
```
animes: ++id, &anilistId, estado, updatedAt          // db.version(3)
// estado: viendo|aldia|pendiente|terminado|abandonado
// además: titulo, temporada, episodios, progreso, emision (RELEASING|FINISHED|…),
//         proximo { episodio, fecha }, crunchyrollUrl, portadaUrl, portada (Blob), nota, createdAt,
//         vistos { 'YYYY-MM-DD': n } (episodios vistos cada día, para el resumen semanal; desde el 2026-12-23)
```
- Incluirlo en la copia de seguridad (sale solo, porque `backup.js` exporta todas las tablas).

### 8.4 Estilo
- **Cielo nocturno** (elegido por el usuario; no sigue la estética manga del Gym): fondo azul noche con estrellas que parpadean, acento **azul cielo** (`--accent-anime`) con **lavanda** como segundo color, tarjetas de cristal (desenfoque) y títulos con brillo.
- **Foto de ambiente**: solo **Lucy en la luna** (`src/modules/anime/assets/lucy-luna.jpg`, elegida por el usuario; las demás se quitaron). Es la cabecera fija del apartado y decora los estados vacíos con distintos encuadres (`fotos.js`).
- La ficha de cada anime usa su portada desenfocada como fondo; el botón de Crunchyroll va en naranja.

### 8.5 Lista inicial
- Cargada en `src/modules/anime/listaInicial.json` (resuelta en AniList el 2026-12-18). Se añade sola **la primera vez** que se abre el apartado si la lista está vacía (marca `anime.listaInicial` en `settings`).
- Vistos → Terminado (o Al día si su última temporada está en emisión o por estrenar).
- **Pendientes del usuario** (25 series y películas + 10 películas de Studio Ghibli, añadidos el 2026-12-18) en `src/modules/anime/listaPendientes.json`, en su **primera temporada** y episodio 0. Se añaden una sola vez (marca `anime.listaPendientes`), saltándose los que ya estén en la lista. "Seguir viendo" → Viendo, primera temporada, episodio 0. Dropped → Abandonado.

## 9. Apartado Sistema (definido y construido el 2026-12-18, Fase 6; inspirado en Solo Leveling)

### 9.1 Funciones
- **Estado del cazador**: nivel, barra de XP, **rango** (E, D, C, B, A, S) y **estadísticas** (Fuerza, Agilidad, Inteligencia, Vitalidad, Percepción).
- **Misiones diarias**: las define el usuario (p. ej. "Leer 20 min"); se marcan cada día y se reinician a medianoche.
- **Retos** (misiones únicas): objetivos que se pone el usuario (p. ej. "Llegar a 10 dominadas"), con un rango de dificultad (E–S) que decide su XP. Se marcan una vez como completados.
- **Entrenos del Gym**: cada día con tipo marcado en Gym da XP automáticamente.
- **Penalización**: si un día con misiones diarias no se completaron todas, al abrir la app (en cualquier apartado; `AvisoPenalizacion` va en el Layout) sale una ventana roja de **"Penalización"** y se pierde la racha de días completos (no se pierde XP). Solo se miran los últimos 30 días y los ya avisados no se repiten.
- Las misiones tienen un **objetivo** opcional en texto ("100", "10km") que se muestra como `[0/100]`. Se pueden **modificar** (nombre y objetivo) tocándolas en "Editar misiones".
- Al completar **todas** las misiones del día sale la ventana **"Misión completada"** con las recompensas: XP ganada, racha y multiplicador. Una misión nueva cuenta desde el día en que se crea; borrarla la archiva desde ese día (la XP ganada se conserva).
- Las ventanas emergentes del Sistema (penalización, LEVEL UP, rango ascendido) **se cierran solo con la X**. La primera vez que se abre el apartado se toma el nivel actual sin avisar.
- **Subir de nivel**: ventana de "LEVEL UP" y puntos para repartir entre las estadísticas. Al cambiar de rango, ventana de "rango ascendido".
- **Misiones semanales** (`periodo: 'semana'`): al crear una misión se elige **Diaria** o **Semanal**. La semanal se marca una vez, el día que se quiera, de lunes a domingo (se guarda en `cumplidas` con la fecha de ese día), da **30 XP** (`XP_MISION_SEMANAL`, con el multiplicador de la racha de ese día) y cuenta para la racha **el domingo**: si al acabar la semana queda alguna sin hacer, ese domingo no es completo (se rompe la racha y salta la penalización). Salen en su propia ventana, "Misión semanal", con los días que quedan.
- **Misiones con cantidad** (`tipo: 'cantidad'`): el usuario las crea como la de sueño, con **mínimo** (desde ahí cuenta como hecha), **ampliación** opcional (desde ahí da la misma XP extra que dormir 8 h), unidad y cuánto suma cada − / +. Se apuntan con botones − y + pequeños. El valor del día se guarda en `cumplidas.valor` (la de sueño antigua usaba `horas`).
- **Agua y sueño** (Fase 9): se crean solas una vez (marca `sistema.misionesBase`). **"Beber 2 L"** es una misión normal. **"Dormir"** (`tipo: 'sueno'`) no se marca con un toque: se apuntan las **horas dormidas**; con **6,5 h** o más cuenta como hecha (no rompe la racha) y con **8 h** o más da XP extra.
- **Resumen semanal** (2026-12-23; `resumen.js`, `ResumenSemanal.jsx`): ventana con la XP de la semana (lunes a domingo), los siete días (misiones completas y entreno) y la comparación con la anterior: entrenos, misiones, racha, episodios y gasto (con las suscripciones). Sale sola el **domingo desde las 18:00** o, si no se abre Hoshi, la próxima vez; una vez por semana entre todos los dispositivos ('sistema.resumenVisto'), nunca si la semana está vacía, y después de la penalización si la hay (`AvisoResumen.jsx`). También se abre con el enlace "Resumen semanal" de Estado, con flechas para ver otras semanas; la que está en curso se compara con los mismos días de la anterior. El gasto se compara, pero no cuenta como mejora. La versión anterior está en la etiqueta **`antes-resumen-semanal`**.
- **Logros** (2026-12-23; `logros.js`, pantalla `/sistema/logros`): 12 series con niveles (58 medallas) de Sistema, Gym, Anime, Links, Música y Economía, con el progreso hasta el siguiente nivel y el más cercano. **No dan XP** y, como ella, se calculan con los registros: si se borra lo que dio uno, deja de contar. Se entra desde Estado, donde se ve cuántos hay y si hay nuevos ('sistema.logrosVistos'). No tienen ventana propia: las celebraciones siguen siendo las de siempre. Para añadir una serie, basta con ponerla en `cargarSeries`. La versión anterior está en la etiqueta **`antes-logros`**.

### 9.2 Números (valores iniciales, ajustables)
- Sueño: cuenta como hecha desde **6,5 h**; **+10 XP** extra si se llega a **8 h** (también se multiplica por la racha).
- XP: misión diaria **10**; bonus por completar todas las del día **20**; día de Gym **30**; reto según rango E 50 · D 100 · C 200 · B 400 · A 700 · S 1000.
- Marcas del Gym (cuentan en "Gym"): **25** por cada marca batida y **100** por cada rango actual de un músculo (D = 100 … S = 500).
- **Racha de misiones** (días seguidos con todas las misiones hechas): la XP de las misiones de cada día se multiplica **+10 % por día de racha, hasta ×2** (día 1 ×1, día 2 ×1,1 … día 11 ×2). Se muestra con una **llama azul** y el número de días.
- **Bajar de nivel** (al perder XP): se retiran los últimos puntos de estadística repartidos que ya no corresponden y sale una ventana roja de **"LEVEL DOWN"** (con el rango si también baja).
- XP para pasar del nivel *n* al *n+1*: **100 + 20·(n−1)**.
- Estadísticas: empiezan en 10; **3 puntos** para repartir por nivel.
- Rango por nivel: E 1–9 · D 10–19 · C 20–34 · B 35–49 · A 50–74 · S 75+.
- La XP total **se calcula** a partir de los registros (misiones, retos y entrenos), así desmarcar algo resta lo que dio.

### 9.3 Modelo de datos (Dexie, `db.version(4)`)
```
misiones:   ++id, createdAt                  // plantillas: nombre, objetivo, desde ('YYYY-MM-DD'), borradaEn
cumplidas:  ++id, &[misionId+fecha], fecha    // misión diaria hecha un día ('YYYY-MM-DD'); la de sueño guarda además `horas`
retos:      ++id, completado, createdAt       // nombre, rango (e|d|c|b|a|s), completado, completadoEn
// settings: 'sistema.stats' (puntos asignados), 'sistema.statsOrden' (orden en que se repartieron),
//           'sistema.nivelVisto', 'sistema.ultimaPenalizacion', 'sistema.resumenVisto' (lunes),
//           'sistema.logrosVistos' (ids 'serie:nivel')
```

### 9.4 Estilo
- La **"!"** del rótulo de cada ventana (Estado, Misión diaria, Estadísticas, Retos y los formularios) es un botón que **despliega una explicación** de esa zona (`ayudas.jsx`; los números salen de las constantes, así siempre coinciden).
- Interfaz de la **ventana del Sistema**: paneles azules translúcidos con borde luminoso, texto blanco/cian, tipografía tipo HUD. Acento azul eléctrico; rojo para la penalización.
- Fotos del usuario en `src/modules/sistema/assets/`: `jinwoo-dagas.jpg` (cabecera), `jinwoo-sombras.jpg` (ventana de LEVEL UP), `despertar.jpg` (rango ascendido) y `estatua.jpg` (penalización, teñida de rojo).
- Colores: `--accent-sistema` (azul eléctrico), `--sistema-cian` (texto), `--sistema-fondo`, `--sistema-rojo`.

## 10. Apartado Links (definido el 2026-12-18, Fase 7; Hunter x Hunter)

### 10.1 Funciones
- **Guardar un link**: el usuario lo **pega** (el iPhone no deja que una PWA salga en el menú Compartir). Botón "Pegar" que lee el portapapeles y campo para pegarlo a mano.
- **Título y miniatura automáticos**: primero **noembed** (`https://noembed.com/embed?url=…`; YouTube, TikTok, X, Vimeo…) y, si no lo reconoce, **microlink** (`https://api.microlink.io/?url=…`; cualquier web, **límite gratuito de ~5 consultas al día**). Ambos permiten CORS. La carta se guarda al momento con el dominio como título y se completa cuando llegan los datos; sin conexión o si fallan, se queda así y el título se puede editar.
- **Categoría automática** según el dominio: Vídeo, TikTok, Red social, **Wish list** (un producto concreto de una tienda), **Tiendas** (la portada de una tienda), Anime y Web (el resto). Se puede cambiar a mano en la ficha de la carta. La música va en su propio apartado (sección 11).
- **Cartas pendientes**: cada link es una **carta de Greed Island** numerada (el número no se reutiliza), con su miniatura, título, categoría y web. Filtro por categoría. Tocar una carta la abre en grande: abrir el link, editar el título, marcar como vista o borrar.
- **El Libro**: al marcarla como vista, la carta pasa al Libro (colección de cartas conseguidas), con una animación de "carta conseguida". Desde el Libro se puede volver a abrir, devolver a pendientes o borrar.

### 10.2 Modelo de datos (Dexie, `db.version(6)`)
```
links: ++id, &numero, estado, createdAt   // estado: pendiente|vista
// además: url, titulo, descripcion, imagen (URL de la miniatura), categoria, dominio, vistaEn
```

### 10.3 Estilo
- Diseño de las **cartas de Greed Island**: marco negro, cabecera con el número, el nombre y el código de categoría en cajas color papel, ilustración en el centro y caja de texto inferior con un borde de textura del color de la categoría.
- Fondo verde bosque y cielo (la isla), acento **verde** de Gon (`--accent-links`).
- Fotos del usuario en `src/modules/links/assets/`: `gon-pescando.jpg` (cabecera), `gon-killua.jpg` (cabecera del Libro), `killua-lengua.jpg` (sin cartas pendientes), `hisoka.jpg` (Libro vacío) y `killua-99.jpg` (ilustración de las cartas sin miniatura).

## 11. Apartado Música (definido el 2026-12-18, Fase 8; Chainsaw Man, arco de Reze)

### 11.1 Funciones
- **Guardar canciones y playlists pegando su link** (Spotify, YouTube / YouTube Music, Apple Music u otros). Botón "Pegar link" y campo manual, como en Links.
- **Datos automáticos**: Spotify con su oEmbed (`https://open.spotify.com/oembed?url=…`: título y portada; **no da el artista**, se escribe a mano), Apple Music con la API de iTunes (`https://itunes.apple.com/lookup?id=…`: título, artista y portada), YouTube con noembed y el resto con microlink (~5 al día). Todos permiten CORS.
- **Buscar por nombre** (además de pegar el link): buscador con el catálogo de Apple (`https://itunes.apple.com/search?…&entity=song`, sin clave y con CORS): título, artista y portada. La canción se guarda con su link de Apple Music y `spotifyUrl: null`; **"Abrir en Spotify"** abre la búsqueda de Spotify con su título y artista. En la ficha se puede pegar después su link de Spotify (`spotifyUrl`) y desde entonces se abre y comparte directo. La API de Spotify no se puede usar (pide servidor o la cuenta del usuario) y song.link cerró su API pública (comprobado el 2026-12-18).
- **Tipo** según el link: canción, o **playlist** (playlists y álbumes).
- **Canciones**: **Por escuchar** y **Escuchadas** (se marcan con un toque). Título y artista editables.
- **Playlists**: tarjeta con nombre y portada; en su ficha se ve el **reproductor oficial de Spotify** (o la lista de YouTube) con sus canciones. Hoshi no lee las canciones de la playlist: **importar las playlists conectando la cuenta de Spotify queda descartado** (decisión del usuario).
- **Abrir** en la app correspondiente (Spotify, YouTube…). No se reproduce dentro de Hoshi salvo el reproductor de las playlists.
- **Compartir**: botón que abre el menú Compartir del iPhone (`navigator.share`, p. ej. AirDrop) y botón **QR** que muestra un código grande con el link para que otro móvil lo escanee (generado en el propio móvil con la librería `qrcode`, MIT; funciona sin conexión).

- **Playlists del usuario** (8, de Spotify) en `src/modules/musica/playlistsIniciales.json` (nombre y portada resueltos el 2026-12-18). Se añaden solas **la primera vez** que se abre el apartado (marca `musica.playlistsIniciales` en `settings`).

### 11.2 Modelo de datos (Dexie, `db.version(7)`)
```
canciones: ++id, tipo, estado, createdAt   // tipo: cancion|playlist; estado: pendiente|escuchada (playlists: null)
// además: url, titulo, artista, portada (URL), plataforma (spotify|youtube|apple|otra), escuchadaEn
```

### 11.3 Estilo
- **Noche de lluvia** del arco de Reze: fondo morado oscuro con gotas de lluvia cayendo, acento **verde** de los ojos de Reze (`--accent-musica`), detalles de vinilo/casete y tipografía con aire de cartel.
- Fotos del usuario en `src/modules/musica/assets/`: `reze-lluvia.jpg` (cabecera, sus ojos bajo la lluvia), `reze-sonrisa.jpg` (nada por escuchar), `denji-flores.jpg` (sin escuchadas) y `reze-ojos.jpg` (sin playlists).

### Deslizar entre pestañas
- `shared/useDeslizarPestanas.js`: deslizar a izquierda o derecha pasa a la pestaña siguiente o anterior en Economía (Gastos / Suscripciones), Música, Anime (estados), Links (categorías), las carpetas de Ideas (Ideas / Hechas) y Progreso del Gym. No actúa si el gesto empieza en un campo o en algo que ya se desplaza en horizontal.
- En los movimientos de Economía, los cobros de suscripciones llevan el logo del servicio (o su inicial, p. ej. la G del Gym); la categoría "Suscripciones" queda solo para el reparto global.

### Logos de servicios
- `shared/LogoServicio.jsx` dibuja el logo de un servicio (Netflix, Spotify, Crunchyroll, YouTube…) a partir de su nombre, con la librería **simple-icons** (CC0). Se usa en las suscripciones de Economía, las renovaciones y estrenos del Calendario, las canciones y playlists de Música y el botón "Ver en Crunchyroll" de Anime.
- Las marcas que no están en simple-icons (Amazon/Prime Video, Disney+, Xbox, ChatGPT, Filmin) salen con su inicial en el color de la marca. Claude sí tiene logo.

## 12. Inicio (definido el 2026-12-18, Fase 9)
- Pantalla de entrada de la app (ruta `/`): **mosaico de tarjetas**, una por apartado, con la foto de su cabecera, su nombre y un **dato vivo** (p. ej. "3/5 misiones", "2 episodios por ver", "3 cartas pendientes").
- La tarjeta de **Sistema** enseña además el **nivel** y la **racha** con su llama azul (`cargarCazador`).
- Sustituye a la tab bar: **no hay barra inferior**. Cada apartado lleva arriba a la izquierda un botón **☆** (`shared/BotonInicio.jsx`, puesto en `Layout.jsx`) que vuelve a Inicio. La pantalla está en `src/modules/inicio/`. Los botones de volver que quedan arriba del todo llevan un margen izquierdo de 46 px para no quedar debajo de la estrella.
- Estilo propio de Hoshi (星): cielo nocturno con estrellas, tarjetas con el color de acento de cada apartado.
- **Orden de serie** (prioridad del usuario, 2026-12-24): Sistema, Gym, Anime, Ideas, Economía, Calendario, Links, Música y Ajustes (`apartados.js`). Al cambiarlo se estrenó la clave 'inicio.orden2', para que un orden guardado antes no lo tapara.
- **Cabecera** (rediseño del 2026-12-18): fecha y botón Editar arriba; en el centro, el emblema (el aro gira muy despacio y el zorro flota) y las letras HOSHI debajo (sin saludo: decisión del usuario). El menú del PC lleva el zorro y las letras. La versión con el kanji 星 está en la etiqueta **`antes-logo-zorro`**. Estrellas que parpadean y una estrella fugaz de vez en cuando. Las tarjetas entran escalonadas y les cruza un destello del color del apartado. Todo respeta `prefers-reduced-motion`.
- **Volver a Inicio**: se vuelve a la misma altura en la que se estaba, sin repetir la animación de entrada (memoria mientras la app está abierta). Al entrar en un apartado se empieza arriba (`Layout.jsx`).
- **Modo editar** (botón "Editar" / "Listo"): las tarjetas tiemblan como en el iPhone; se **pulsan y arrastran** para cambiarlas de sitio (una copia sigue al dedo), el botón **1/2** hace que ocupen una o las dos columnas (cualquier tarjeta; de serie, Sistema y Ajustes van anchas) y un ojo las oculta. Se guarda en `settings` ('inicio.orden2', 'inicio.ocultos' e 'inicio.anchas'). Si queda un número impar de tarjetas pequeñas, la última se pone ancha para no dejar hueco.
- La versión anterior de Inicio está en la etiqueta de Git **`inicio-mosaico-v1`**, por si se quiere volver a ella.

## 13. Apartado Economía (definido el 2026-12-18, Fase 10; Tensei Shitara Slime Datta Ken)
- **Gastos**: importe en €, categoría (Comida, Súper, Transporte, Ocio, Ropa, Casa, Salud, Otros), fecha y nota opcional. Se apuntan en dos toques.
- **Presupuesto mensual** total, con barra de lo que se lleva gastado en el mes.
- **Gráfica por categoría** del mes y comparación con meses anteriores.
- **Suscripciones**: nombre, importe, periodicidad (mensual o anual) y día de cobro. Total al mes y al año y próxima renovación de cada una. **Cuentan en el gasto del mes** al llegar su día de cobro.
- **Suscripciones del usuario** (Spotify, Gym, Claude y Crunchyroll, mensuales) en `src/modules/economia/suscripcionesIniciales.json`, con la fecha de su primer cobro (Crunchyroll también se pagó el 15 de diciembre; un arreglo de una sola vez, marca `economia.ajusteCrunchyroll`, lo corrige si ya se había cargado con el 15 de enero). Inicio y Calendario también las cargan. Se añaden solas **la primera vez** que se abre Economía (marca `economia.suscripcionesIniciales`), saltándose las que ya existan con el mismo nombre.
- **Modelo de datos** (`db.version(8)`): `gastos: ++id, fecha, categoria, createdAt` (importe, nota) y `suscripciones: ++id, createdAt` (nombre, importe, periodo mes|anio, dia, mes, desde). Presupuesto en `settings` ('economia.presupuesto'). Los cobros de suscripciones no se guardan: se calculan (`cobrosDelMes` en `data.js`) y salen en los gastos con la categoría "Suscripciones".
- **Estilo Tempest**: fondo azul noche, acento **azul Rimuru** (`--accent-economia`), cantidades en **oro** (`--economia-oro`) y paneles redondeados y translúcidos como un slime. Pestañas Gastos / Suscripciones.
- Fotos del usuario en `src/modules/economia/assets/`: `tempest-valle.jpg` (cabecera: Rimuru sobre el tocón ante Tempest), `rimuru-perfil.jpg` (tarjeta de Inicio y sin suscripciones), `rimuru-mascara.jpg` (mes sin gastos) y `guy-pagar.jpg` (Guy Crimson, aviso de presupuesto superado).

## 14. Apartado Calendario (definido el 2026-12-18, Fase 11; Frieren)
- Pantalla única (`src/modules/calendario/`): **vista de mes** (lunes a domingo; se cambia con las flechas o **deslizando** a izquierda o derecha), el **día elegido** con sus fechas, **próximos pagos** (bloque plegable; el próximo cobro de cada suscripción, con su logo o su inicial si no es una marca, p. ej. Gym), **próximas fechas** (estrenos, cumpleaños y eventos; plegable) con cuenta atrás ("Hoy", "Mañana", "En 5 días") y la lista de **cumpleaños** (plegable). Plegado, cada bloque solo enseña su título y lo más cercano; se recuerda en el móvil (`localStorage`). Los cumpleaños solo salen en las listas si faltan **30 días o menos** (en el mes se ven siempre).
- **Cumpleaños**: se repiten cada año. Se apuntan con el día y el mes del día elegido y un campo opcional de **año de nacimiento**; con él dice la edad que cumple ("Cumple 54 años", y ya al apuntarlo, "Este año cumple…"). Salen con una 🎂 en el día.
- **Eventos y citas**: título, día, hora opcional, nota y un **emoji** a elegir (o cualquiera escrito con el teclado de emojis). El emoji sale en la esquina del día en el mes (la 🎂 tiene prioridad).
- **Renovaciones de suscripciones** (de Economía, `cobrosDelMes`) y **estrenos de anime** (próximo episodio de las series Viendo o Al día) salen solos, sin guardarse.
- **Gym, sutil**: solo una rayita roja bajo el número de los días entrenados.
- Se apunta con "+ Apuntar en este día"; con el formulario abierto, **tocar otro día del calendario cambia la fecha** que se apunta. Tocar un evento o cumpleaños lo borra (con confirmación). Sin notificaciones push.
- **Modelo de datos** (`db.version(9)`): `fechas: ++id, tipo, fecha, createdAt` — `cumple` (nombre, dia, mes, anio o null) y `evento` (titulo, fecha, hora, nota, emoji). Entra en la copia de seguridad.
- **Estilo**: noche de bosque verde con pétalos flotando, acento **verde salvia** (`--accent-calendario`), detalles en **oro viejo** (`--calendario-oro`) y paneles como páginas de grimorio. Lema: **"Que el tiempo no se te escape"**.
- Fotos del usuario en `src/modules/calendario/assets/`: `frieren-escribiendo.jpg` (cabecera, a la luz del candil), `frieren-bosque.jpg` (tarjeta de Inicio), `atardecer.jpg` (sin próximas fechas) y `grupo-escaleras.jpg` (sin cumpleaños).

## 15. Hoshi Server: sincronización iPhone ↔ PC (construido el 2026-12-22)

**Local primero**: Hoshi funciona igual con el PC apagado. Los cambios se guardan en el dispositivo y se sincronizan cuando el servidor está disponible. Sin servicios de pago, sin abrir puertos y sin Tailscale Funnel.

### 15.1 Piezas
- **Servidor** (`server/`, con su propio `package.json`): Node 24 + Express + SQLite (`node:sqlite`, incluido en Node). Solo escucha en `127.0.0.1:3001`; **Tailscale Serve** lo publica con HTTPS en la red privada. No entra en el build de Vite.
- **App** (`src/sync/`): `config.js` (qué se sincroniza), `queue.js` (middleware de Dexie y cola), `aplicar.js` (aplicar cambios y choques), `engine.js` (cuándo y en qué orden), `client.js` (API), `serialization.js` (Blob ↔ base64), `useSync.js` (estado para la interfaz).
- **Interfaz**: sección Hoshi Server de Ajustes (`ajustes/components/`) y un puntito junto a la fecha en Inicio (`IndicadorSync.jsx`), solo si está vinculado.

### 15.2 Comandos (en la carpeta del proyecto)
- `npm run server`: arranca el servidor (si no hay dispositivos, muestra un código para vincular).
- `npm run server:codigo`: código para vincular otro dispositivo (un solo uso, 30 minutos).
- `npm run server:restaurar -- <copia>`: restaura una copia del servidor (con él cerrado). Los dispositivos vuelven a subir lo que tienen, así que no sirve para volver atrás en el tiempo: para eso, importar un JSON.
- `npm run server:auto`: lo arranca solo y oculto al iniciar sesión en Windows (tarea programada "Hoshi Server", activada el 2026-12-22); con `-- -Quitar` se para y se desactiva. Si el servidor se cae, se vuelve a abrir a los 15 s (`oculto.vbs`). Tras cambiar código de `server/`, repetir `npm run server:auto` para reiniciarlo.
- La primera vez: `npm install` dentro de `server/` y `tailscale serve --bg 3001`.

### 15.3 Cómo funciona
- Cada registro tiene un **`syncId`** global además del `id` local (`db.version(10)`). Donde solo puede haber uno se saca de sus datos (`dia:2026-12-22`, misión + día, misión + semana, misiones base, playlists y suscripciones iniciales), para que no se duplique entre dispositivos.
- El **middleware** apunta cada escritura en `syncQueue` dentro de la misma transacción: una fila por registro, con los campos cambiados. **No hace falta tocar los apartados**, pero una tabla nueva hay que añadirla a `TABLAS` en `src/sync/config.js` y en `server/config.js`, con `&syncId` en su esquema. Además, su `upgrade` debe poner el `cursor` a 0 (como la versión 11), porque un dispositivo sin actualizar se salta los registros de tablas que no conoce, y hay que reiniciar el servidor (`npm run server:auto`) **antes** de publicar la app.
- El servidor da a cada cambio una **revisión** que siempre crece (no se fía de los relojes). Solo acepta cambios de un dispositivo que ya ha descargado todo lo anterior; si no, responde 409 y el dispositivo descarga primero. Los borrados dejan una **lápida** para que nada reaparezca.
- **Choques**: campos distintos se juntan; si es el mismo campo **gana el cambio más reciente** (decisión del usuario, 2026-12-22), aunque se suba antes, y la otra versión se guarda en `syncConflicts` y se puede recuperar en Ajustes ("Cambios en dos sitios"). Entre borrar y editar, también manda lo último que se hizo.
- Para saberlo, cada fila de la cola guarda **cuándo** se editó (`editado`) y **cómo estaba** cada campo antes (`antes`: así se distingue si el otro dispositivo también lo tocó). Al subir se manda cuánto hace del cambio (`hace`) y el servidor lo apunta con su propio reloj, para no depender de la hora de cada dispositivo.
- **Cuándo**: al abrir, al volver a la app, al recuperar la conexión, 2 s después de un cambio y cada minuto; con el PC apagado, cada vez más espaciado (hasta 10 min). iOS no deja sincronizar con la app cerrada.
- **Aviso "Sincronizado"** (2026-12-23, `app/AvisoSync.jsx`): cápsula arriba, con una estrella fugaz que enciende la de Hoshi y cuántos cambios se han recibido y enviado. Se va sola a los 3 segundos. Sale al abrir la app, al pulsar "Sincronizar ahora", al vincular y cuando llega algo de otro dispositivo; al volver a la app sin novedades, como mucho cada 10 minutos. Las pasadas automáticas que solo suben lo propio no avisan.
- La ventana de penalización espera a la sincronización en marcha (máx. 5 s).
- **No se sincroniza**: el token, la cola, `anime.ultimaActualizacion` y las portadas de anime (cada dispositivo se las descarga de AniList).
- Al vincular un dispositivo con el servidor ya con datos, se pregunta: **usar los del servidor** o **juntar los dos**.

### 15.4 Seguridad y copias
- Un **token por dispositivo**; el servidor solo guarda su hash. Se pueden quitar dispositivos desde Ajustes. El token no entra en la copia JSON.
- La red de Tailscale del usuario tiene **equipos de otras personas**: pueden llegar a la dirección, pero sin token solo ven que el servidor existe.
- CORS solo para la web de Hoshi (`ORIGENES`). `server/.env`, `server/data` y `server/backups` están en `.gitignore`.
- **Copias** en `server/backups`: una al día y otra antes de migrar; se conservan 7 diarias y 4 semanales.
- `PROTOCOLO` (en los dos `config.js`): se sube en ambos si cambia algo incompatible; la app deja de sincronizar y avisa, sin tocar datos.

## 16. Hoshi en el PC (construido el 2026-12-22)

La misma app, con otra disposición **a partir de 1000 px de ancho**. Por debajo no cambia nada: **el iPhone manda** y cualquier estilo de PC va dentro de `@media (min-width: 1000px)`.

- **Menú lateral** (`app/MenuLateral.jsx`, solo se descarga en el PC) en lugar de la estrella ☆: los apartados en el orden de Inicio (sin los ocultos), con su foto y su dato vivo. Entre 1000 y 1279 px solo se ven las fotos.
- **Cabeceras** (2026-12-23): la foto ocupa **todo el ancho**. `shared/FotoCabecera.jsx` elige con `<picture>` entre la foto del móvil y la del PC, con su propio encuadre (`encuadrePC`). Las horizontales del PC, elegidas por el usuario, se llaman `banner-*.jpg` en los assets de cada apartado: el iPhone no las descarga (`vite.config.js`). **No estirar fotos pequeñas** (al usuario no le gustan pixeladas ni con el personaje cortado): si la foto no llega a unos 1700 px, el banner se monta con ella a su tamaño y el escenario prolongado. Así están Anime (cielo y suelo lunar), Sistema (el ejército, en espejo a los lados). Versiones anteriores: etiquetas **`antes-banners`** y **`antes-banners-2`**.
- **Inicio**: cuatro columnas, para ver todos los apartados sin bajar. Las tarjetas ocupan una o dos, como en el iPhone.
- **Columnas**: Gym (contadores | mes), Progreso (cuerpo de lado a lado; debajo, reparto | recuento), Economía (mes y formulario | gráficas; debajo, movimientos), Suscripciones (totales arriba; lista | formulario), Calendario (mes grande con los nombres dentro de cada día | día elegido y listas), Sistema (estado y estadísticas | misiones y retos), Links y Música (formulario | lista), Ideas y Anime (rejilla) y Ajustes (copia | Hoshi Server; debajo, Revivir datos). Las fichas y los formularios de editar van centrados y estrechos.
- **Todo a nivel** (petición del usuario, 2026-12-24): las columnas acaban a la misma altura (`data-nivel`: crece la última tarjeta de cada una), `data-entera` pone una tarjeta de lado a lado y los botones se alinean con el campo de al lado. Excepciones: Links y Música, cuyas listas pueden ser muy largas, y el mes del Calendario, que crece como mucho hasta 900 px.
- **Pantalla del usuario: 27", 1920×1080** (probar a 1920×950, lo que deja libre el navegador). Por eso el contenido llega a 1440 px y las cabeceras no pasan del 35 % del alto de la ventana.
- **Teclado** (`shared/teclado.js`): **1–9** abren los apartados y **0** Inicio; **← →** cambian de mes en Gym, Economía y Calendario; **Ctrl + V** en Links o Música guarda el link copiado sin tocar nada más. No actúan mientras se escribe ni con una ventana abierta (que se siguen cerrando solo con la X).
- **Cómo se hace**: lo común está en `styles/pc.css` y se marca en el HTML con `data-cabecera`, `data-titulo`, `data-fondo`, `data-pagina` (`dos`, `ficha`) y `data-columna` (en el móvil es `display: contents`, como si no existiera). Lo propio de cada apartado, al final de su CSS, bajo "PC". `shared/usePC.js` dice si se está en pantalla de PC.

## 17. Apartado Ideas (definido y construido el 2026-12-23, Fase 18; Gachiakuta)
- **Carpetas** (`src/modules/ideas/`): las crea el usuario con nombre, emoji y color; se editan o borran desde dentro. **Borrar una carpeta no borra sus ideas**: pasan a "Sin clasificar". La carpeta **Aeternus** (su juego) se crea sola la primera vez (marca `ideas.carpetaInicial`, syncId fijo `carpeta:aeternus`).
- **Apuntar rápido**: un campo arriba; la primera línea es el título y el resto, el texto. Desde la pantalla principal se elige carpeta o queda en "Sin clasificar" (solo sale si tiene algo). En el PC, Ctrl + Intro la guarda.
- **Idea**: título y texto que **se guardan solos** mientras se escribe (y al salir), cambiar de carpeta, fijar arriba, marcar como hecha y borrar. Dentro de una carpeta, pestañas Ideas / Hechas.
- **Buscador** en todas las ideas (título, texto y carpeta), sin distinguir tildes ni mayúsculas.
- **Modelo de datos** (`db.version(11)`): `carpetas: ++id, &syncId, createdAt` (nombre, emoji, color, dibujo, foto) e `ideas: ++id, &syncId, carpeta, createdAt` (titulo, texto, fijada, hecha, updatedAt). `ideas.carpeta` guarda el **syncId** de la carpeta (o null), no su id local; si esa carpeta ya no existe, la idea sale en "Sin clasificar".
- **Estilo** (2026-12-24; al usuario no le convencieron ni el grafiti, ni los recortes con tijeras, ni las fichas con emoji, ni el fondo marrón): **página de manga** (`components/Vinetas.jsx`). Cada carpeta es una viñeta cortada en diagonal, con borde de papel y su dibujo a toda la caja: de tres en tres en el PC, siempre del mismo tamaño (estiradas se veían pixeladas; el hueco de la última fila es "+ Nueva carpeta"), y una debajo de otra en el iPhone (al usuario le encanta así: no tocarlo). Por dentro, la misma viñeta hace de portada. Fondo **carbón azulado** (`--ideas-fondo`) y acento **amarillo** de los ojos de Riyo (`--accent-ideas`), su personaje favorito. Lema: **"Aquí no se tira nada"**. Versiones anteriores: etiquetas **`antes-ideas-carpetas`** (recortes) y **`antes-logo-zorro`** (fichas).
- **Dibujo de la carpeta**: `dibujo` (id de `DIBUJOS` en `data.js`; las imágenes, en `dibujos.js`) o `foto`, una imagen de la galería reducida a 1000 px, que manda sobre el dibujo y se sincroniza. Al crear una se propone el dibujo menos repetido; las de antes llevan uno según su puesto.
- Fotos del usuario en `src/modules/ideas/assets/`: `riyo-mascara.jpg` (cabecera del iPhone), `banner-gachiakuta.jpg` (la del PC: su collage, girado), `dibujo-*.jpg` (carpetas), `riyo-tijeras.jpg` (tarjeta de Inicio, carpeta vacía y dibujo), `rudo-mirada.jpg` (sin ideas hechas y dibujo) y `enjin-paraguas.jpg` (buscador sin resultados y dibujo).
