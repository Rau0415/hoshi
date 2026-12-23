---
name: Hoshi
description: Un cielo nocturno que reúne muchos mundos de anime, uno por apartado.
colors:
  noche: "#0d0d0f"
  carbon: "#18181b"
  carbon-alto: "#232327"
  filete: "#2e2e33"
  crema: "#efe6d2"
  crema-apagado: "#9a9387"
  tinta: "#0a0a0a"
  estrella: "#ffe27a"
  estrella-viva: "#ffd84a"
  gym: "#a3181f"
  gym-carmesi: "#c21f27"
  anime: "#8ec5ff"
  anime-lavanda: "#b9a7ff"
  anime-noche: "#070b1c"
  sistema: "#4fb3ff"
  sistema-cian: "#a8e6ff"
  sistema-fondo: "#03070f"
  sistema-rojo: "#ff3b4e"
  links: "#5cc46f"
  links-bosque: "#13301d"
  links-papel: "#f1ecdc"
  musica: "#9be36d"
  musica-fondo: "#120b1c"
  economia: "#5ec8f0"
  economia-oro: "#f2c14e"
  economia-fondo: "#0d2230"
  calendario: "#a8d5ba"
  calendario-oro: "#e8c77a"
  calendario-fondo: "#13231c"
  ideas: "#e6d935"
  ideas-fondo: "#0e1116"
  ajustes: "#b6e35a"
  ajustes-pizarra: "#161b18"
  ajustes-tiza: "#eef0e8"
  rango-e: "#b7c3d0"
  rango-d: "#7fe0a0"
  rango-c: "#7fd0ff"
  rango-b: "#b59bff"
  rango-a: "#ff8a8a"
  rango-s: "#ffd66b"
typography:
  display:
    fontFamily: "'Bebas Neue', 'Oswald', Impact, sans-serif"
    fontSize: "58px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.04em"
  headline:
    fontFamily: "'Bebas Neue', 'Oswald', Impact, sans-serif"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.04em"
  title:
    fontFamily: "'Bebas Neue', 'Oswald', Impact, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.08em"
  body:
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.18em"
rounded:
  tinta: "3px"
  campo: "10px"
  control: "12px"
  base: "14px"
  panel: "18px"
  pastilla: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "14px"
  lg: "16px"
  xl: "22px"
components:
  button-gym:
    backgroundColor: "{colors.gym-carmesi}"
    textColor: "{colors.crema}"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-anime:
    backgroundColor: "{colors.anime}"
    textColor: "#0a1030"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-sistema:
    backgroundColor: "{colors.sistema}"
    textColor: "#021022"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-links:
    backgroundColor: "{colors.links}"
    textColor: "#06160c"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-musica:
    backgroundColor: "{colors.musica}"
    textColor: "#0f1a08"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-economia:
    backgroundColor: "{colors.economia}"
    textColor: "#062030"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-calendario:
    backgroundColor: "{colors.calendario}"
    textColor: "#0f1d16"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  button-ajustes:
    backgroundColor: "{colors.ajustes}"
    textColor: "#10140f"
    rounded: "{rounded.base}"
    padding: "0 18px"
    height: "48px"
  boton-inicio:
    backgroundColor: "rgb(0 0 0 / 0.45)"
    rounded: "50%"
    size: "44px"
  tarjeta-inicio:
    textColor: "{colors.crema}"
    rounded: "{rounded.base}"
---

# Design System: Hoshi

## Overview

**Creative North Star: "Un cielo, muchos mundos"**

Hoshi (星) es un cielo nocturno. Inicio es ese cielo: negro, sereno, con estrellas que parpadean y el zorro celeste del logo en el centro. Cada apartado es una estrella a la que se entra, y dentro hay un mundo de anime completo, con su personaje, su paleta, su material y su clima.

Lo que cambia de un mundo a otro es el ambiente: tinta y papel en Gym, cristal en Anime, luz de interfaz en Sistema, cartas en Links, lluvia en Música, slime en Economía, grimorio en Calendario, viñetas de manga en Ideas y tiza en Ajustes. Lo que no cambia es cómo se usa: una cabecera con foto y un título enorme arriba, los controles debajo, la vuelta a Inicio siempre en el mismo sitio y el mismo par de letras. Así cada apartado sorprende, pero ninguno hay que aprenderlo de nuevo.

Hoshi no debe parecer una app genérica (tarjetas grises iguales y un solo color), ni una app de oficina (un panel frío de tablas y formularios), ni algo recargado donde cueste leer o encontrar lo que se busca, ni algo infantil de colores chillones y pegatinas.

**Key Characteristics:**
- Tema oscuro siempre; cada apartado tiene su propia noche, no un negro común.
- Un acento por apartado, que tiñe botones, bordes, foco y su tarjeta en Inicio.
- Títulos muy grandes en Bebas Neue sobre fotos que se funden con el fondo.
- Botones y paneles emparentados, con el toque de su mundo en el color, el borde y la textura.
- El movimiento es ambiente en los fondos y espectáculo solo en los logros.

## Colors

Noches profundas y distintas, iluminadas por un único acento vivo en cada mundo.

### Primary
Cada apartado redefine `--accent` y `--on-accent` con `[data-module]`; los componentes comunes usan esas dos variables, nunca un color fijo.
- **Rojo de tinta** (#a3181f): acento de Gym; en los detalles vivos (botón principal, sombras, impresión del título) pasa a **carmesí** (#c21f27).
- **Azul cielo** (#8ec5ff): acento de Anime.
- **Azul eléctrico** (#4fb3ff): acento de Sistema; borde y brillo de sus ventanas.
- **Verde de Gon** (#5cc46f): acento de Links.
- **Verde de Reze** (#9be36d): acento de Música.
- **Azul Rimuru** (#5ec8f0): acento de Economía.
- **Verde salvia** (#a8d5ba): acento de Calendario.
- **Amarillo ácido** (#e6d935): acento de Ideas.
- **Lima de la petrificación** (#b6e35a): acento de Ajustes.

### Secondary
- **Dorado de estrella** (#ffe27a, y #ffd84a en estados activos): el color propio de Hoshi. Solo en el modo editar de Inicio y en el aviso de sincronización.
- **Lavanda** (#b9a7ff): segundo color de Anime; cierra sus degradados y marca los episodios nuevos.
- **Cian del Sistema** (#a8e6ff): texto de todo el apartado Sistema.
- **Oro de moneda** (#f2c14e): cantidades de dinero en Economía.
- **Oro viejo** (#e8c77a): filetes y rótulos de Calendario.
- **Rojo de penalización** (#ff3b4e): ventanas de penalización y de bajada de nivel del Sistema.

### Tertiary
Escala de rangos, compartida por Sistema y las marcas de Gym: **E** gris (#b7c3d0), **D** verde (#7fe0a0), **C** azul (#7fd0ff), **B** violeta (#b59bff), **A** rojo claro (#ff8a8a) y **S** dorado (#ffd66b).

### Neutral
- **Noche** (#0d0d0f): fondo base de Inicio y Gym.
- **Carbón** (#18181b) y **carbón alto** (#232327): tarjetas comunes y elementos elevados.
- **Filete** (#2e2e33): bordes comunes.
- **Crema** (#efe6d2): texto general y "papel" de Gym; **crema apagado** (#9a9387) para lo secundario.
- **Noches propias**: Anime (#070b1c), Sistema (#03070f), Links (#13301d), Música (#120b1c), Economía (#0d2230), Calendario (#13231c), Ideas (#0e1116) y Ajustes (#161b18).

### Named Rules
**The Una Luz Por Mundo Rule.** Un apartado se ilumina con su acento y, como mucho, un segundo color propio. El acento de otro apartado no entra en él.

**The Rango Es Rango Rule.** Los seis colores de rango significan lo mismo en toda la app. No se usan para decorar otras cosas ni se cambian en un solo sitio.

**The Acento Legible Rule.** Sobre fotos o fondos muy oscuros, el texto en color de acento se aclara (`color-mix(in srgb, var(--accent) 65%, white)`), para que también se lea el rojo de Gym.

## Typography

**Display Font:** Bebas Neue (con Oswald, Impact)
**Body Font:** Inter (con system-ui)

Bebas Neue, alta y estrecha, pone la voz de cartel, de portada y de rótulo; Inter se ocupa de todo lo que hay que leer o tocar. Las dos van dentro de la app para que funcionen sin conexión (Inter en 400, 600 y 700).

### Hierarchy
- **Display** (400, 56 a 64px en el iPhone y 84px en el PC, interlineado 1): el nombre del apartado sobre la foto de cabecera.
- **Headline** (400, 34px, 1.1): títulos de pantallas interiores y cifras protagonistas.
- **Title** (400, 18 a 26px, espaciado 0.04 a 0.08em): subtítulos, nombres de tarjeta y botones grandes de Gym.
- **Body** (400, 16px, 1.5): texto y campos. Los campos nunca bajan de 16px.
- **Body small** (400 o 600, 13 a 15px): datos de lista, notas y texto secundario.
- **Label** (600 o 700, 12 a 13px, espaciado 0.12 a 0.22em, mayúsculas): rótulos de panel en Sistema, Economía y Calendario.

### Named Rules
**The Dos Voces Rule.** Bebas Neue y Inter, nada más. El carácter de cada mundo sale del tratamiento del título (impresión roja, brillo, trazo, tiza), no de otra fuente. Hay dos excepciones: las letras HOSHI del logo, que son una imagen, y los números y códigos de las cartas de Greed Island, en Times.

**The Dieciséis Rule.** Ningún campo de texto baja de 16px: con menos, Safari amplía la página al tocarlo.

## Layout

**iPhone primero en el código, los dos igual en la importancia.** La base es una columna con 16px a los lados y tarjetas separadas 14px. Se respetan los márgenes seguros (`--safe-*`) y las cabeceras suben por debajo de la isla dinámica. La cabecera ocupa entre 62vw y 86vw de alto, según el apartado.

**PC, desde 1000px.** Aparece el menú lateral (84px, solo fotos; 244px con nombres desde 1280px). El contenido no pasa de 1440px (Inicio, 1240px) y se reparte en dos columnas iguales separadas 22px; las fichas y formularios se quedan en 720px. La cabecera mide entre 280 y 440px, sin pasar del 35 % del alto de la ventana (220 a 330px en las pantallas interiores) y su foto ocupa todo el ancho, con una sombra a la izquierda para el título.

**Inicio.** Mosaico de 2 columnas con 12px de separación en el iPhone y de 4 con 16px en el PC. Cualquier tarjeta puede ocupar una o dos.

**Ritmo.** Separaciones de 4, 6, 8, 10, 12, 14, 16 y 22px. Lo más usado es 8px dentro de un grupo y 14px entre tarjetas.

### Named Rules
**The Mismo Sitio Rule.** Cabecera, título, pestañas, contenido y vuelta a Inicio están en el mismo lugar en todos los apartados. El mundo cambia; el mapa, no.

## Elevation & Depth

Los botones comparten el canto y los paneles, una sombra suave (`0 8px 22px rgb(0 0 0 / 0.3)`). Encima, cada mundo añade la luz de su material.

### Shadow Vocabulary
- **Canto** (`0 4px 0 var(--tecla-canto)`, el tono oscuro del acento): botones principales de todos los apartados. En los secundarios, 3px y más suave.
- **Tinta:** sombra dura y sin difuminar, solo en las cartelas y los contadores de Gym.
- **Cristal:** desenfoque del fondo en los paneles de Anime (`blur(14px)`) y Música (`blur(10px)`).
- **Luz de ventana** (`0 0 14px rgb(60 160 255 / 0.35), inset 0 0 22px rgb(60 160 255 / 0.12)`): paneles y ventanas del Sistema.
- **Tarjeta de Inicio** (`0 6px 18px #0008`): flota sobre el cielo; al arrastrarla, `0 18px 40px #000c` con halo del acento.

### Named Rules
**The Un Material Rule.** El canto es de todos; el resto de efectos no se mezcla: donde hay tinta no hay cristal, y donde hay cristal no hay luz de ventana.

## Shapes

Botones, campos y paneles comparten esquina en toda la app: 14px los dos primeros y 18px los paneles. Quedan casi rectas (3px) las ventanas emergentes del Sistema y las cartelas de Gym. Los filtros y las pestañas usan la misma esquina de 14px.

El borde es parte del dibujo: de 2px en crema o tinta en Gym, luminoso y con dos esquinas marcadas en Sistema, papel con doble filete en Links, filete dorado interior en Calendario y tiza discontinua (1.5px) en Ajustes. El resto usa un borde fino del acento, muy transparente.

Las fotos se funden con el fondo por abajo, en la cabecera, o por la izquierda, en el PC. Los círculos quedan para la estrella de Inicio, los botones de cerrar y los retratos.

## Components

Parecidos entre sí, pero con su toque.

**The Misma Familia Rule.** Decisión del usuario (2026-12-23): todos los botones y paneles comparten una base (misma forma, mismo tamaño y misma respuesta al pulsar), y cada apartado pone su toque en el color, el borde y la textura. La base se llama **Tecla** y está en `src/styles/base.css` (`tecla`, `tecla-suave`, `lamina` y `hueco-texto`); cada apartado la usa con `composes` y solo cambia sus variables:

- **Botón:** 48px de alto como mínimo, esquinas de 14px, Inter 600 a 16px en todos los apartados. El principal va en el acento con un canto de 4px debajo, en su tono oscuro; el secundario, casi transparente, con borde de 1.5px y canto de 3px más suave. Al pulsar, el botón baja y el canto se acorta.
- **Panel:** esquinas de 18px, 16px de relleno y borde de 1.5px (2px en Gym).
- **Campo:** 48px de alto, esquinas de 14px y fondo hundido.
- **El toque de cada apartado:** trama y rayado en Gym, estrellas y degradado a lavanda en Anime, esquinas luminosas y rayas en Sistema, papel con doble filete en Links, lluvia en Música, brillo de slime en Economía, filete dorado en Calendario y tiza discontinua en Ajustes.
- **Fuera de la base:** cartas de Links, celebraciones, ventanas emergentes, cabeceras y tarjetas de Inicio.

### Buttons
- **Principal:** acento con la textura del apartado y canto. Al pulsar baja 3px y el canto se queda en 1px.
- **Secundario:** la misma forma, casi transparente. Al pulsar baja 2px.
- **Ratón y teclado (PC):** al pasar por encima aclara (`brightness(1.15)`); el foco es un contorno de 2px del acento aclarado, separado 2px.
- **Desactivado:** opacidad de 0.45.
- **Crunchyroll:** la misma tecla en naranja.
- **Controles pequeños:** los − y + de las misiones conservan su tamaño (22px).

### Tabs / Filters
Base común en `src/styles/base.css` (decisión del usuario, 2026-12-23). La opción elegida (`opcion-elegida`) es siempre una tecla levantada: color y textura del apartado, con canto de 2px.
- **Carril** (`carril`, `carril-opcion`): dos o tres opciones que se excluyen, en un hueco hundido. Pestañas de Economía y Música, periodo en Gym y Economía, y tipos en Sistema y Calendario.
- **Ficha** (`filtro-ficha`): muchas opciones, sueltas y en fila. Filtros y estados de Anime, y categorías de Links, donde cada una conserva su color.
- **Tamaño y texto:** 44px de alto como mínimo; las no elegidas van en un tono claro del apartado, nunca con opacidad.
- **Rejillas aparte:** los tipos de entreno, las categorías de gasto, los emojis y la dificultad de los retos conservan su propio dibujo.

### Chips
- **Rango:** placa de 26px con la letra en Bebas Neue y el borde del mismo color; la S, además, brilla.
- **Episodio nuevo:** pastilla lavanda de 11px que late despacio.

### Cards / Containers
- **Viñeta (Gym):** carbón con rayado diagonal, borde crema de 2px; en versión papel, crema con trama roja en la esquina.
- **Cristal (Anime, Música):** translúcido y desenfocado; con estrellas en Anime y lluvia en Música.
- **Ventana (Sistema):** degradado azul casi negro, borde luminoso y dos esquinas brillantes.
- **Slime (Economía):** translúcido, con un brillo suave arriba.
- **Grimorio (Calendario):** papel verde oscuro con filete dorado interior.
- **Viñetas (Ideas):** carpetas como página de manga, cortadas en diagonal, con borde de papel (#f3ead8) y su dibujo a toda la caja, sobre fondo carbón azulado.
- **Pizarra (Ajustes):** casi transparente, con borde de tiza discontinuo.
- **Carta (Links):** papel claro con doble filete.
- **Relleno:** 16px en los paneles principales.

### Inputs / Fields
- **Forma:** 48px de alto, esquinas de 14px, fondo hundido y borde de 1.5px. En Links y en el papel de Gym son de papel claro con texto oscuro.
- **Foco:** el borde pasa al acento, con un anillo de 3px al 25 %.

### Navigation
- **iPhone:** sin barra inferior. Una estrella ☆ fija arriba a la izquierda (círculo de 44px, negro al 45 %, borde del acento) vuelve a Inicio y se esconde si hay una ventana abierta.
- **PC:** menú lateral con cielo nocturno, foto, nombre y dato vivo. El activo se tiñe de su acento.
- **Pestañas:** se tocan o se cambian deslizando.

### Ventanas emergentes
Se cierran solo con su X (44px); nunca solas. Van por encima de todo, sobre una capa oscura que deja ver la pantalla.

### Tarjeta de Inicio (propia de Hoshi)
La foto del apartado llena la tarjeta y se oscurece por abajo, donde van el nombre en Bebas Neue y un dato vivo en el acento aclarado. Entra subiendo y enfocándose (520ms, escalonada) y le cruza un destello del acento.

### Carta de Greed Island (propia de Links)
Marco negro, número, nombre y código en cajas de papel, ilustración 16:11 y un marco de textura con el color de la categoría. Todas sus medidas van en `em`: su tamaño se cambia solo con `font-size`.

### Celebraciones (propias de Gym y Sistema)
Página de manga "LUCK: 1%", sello de rango y ventanas de nivel. Son el único momento en que el movimiento toma la pantalla entera, con curvas que se pasan y vuelven (`cubic-bezier(0.2, 1.4, 0.4, 1)`).

## Do's and Don'ts

### Do:
- **Do** construir cada apartado nuevo con un anime propio: noche, acento, material, foto de cabecera y lema.
- **Do** acercar botones y paneles a una base común cuando se rediseñen, dejando el toque de cada apartado en el color, el borde y la textura.
- **Do** usar `--accent` y `--on-accent` en los componentes comunes, para que cada mundo los tiña.
- **Do** dar a todo botón 44×44px de zona táctil; si se ve más pequeño, ampliarla con un `::after` invisible.
- **Do** comprobar cada cambio a 430×932 y por encima de 1000px; los dos importan igual.
- **Do** apagar las animaciones de ambiente con `prefers-reduced-motion`.
- **Do** mantener los toques en 150ms (`--transition-fast`) y las aperturas entre 200 y 500ms.
- **Do** guardar el movimiento espectacular para los logros.
- **Do** etiquetar en Git la versión anterior antes de rediseñar algo.

### Don't:
- **Don't** convertirla en una app genérica: nada de tarjetas grises iguales con un solo color para todo.
- **Don't** convertirla en una app de oficina: los datos se cuentan con cifras grandes, barras y tarjetas, no con tablas frías.
- **Don't** recargarla: si un efecto dificulta leer o encontrar algo, sobra el efecto.
- **Don't** hacerla infantil: ni colores chillones ni pegatinas.
- **Don't** mezclar materiales de dos mundos en una misma pantalla.
- **Don't** añadir una tercera fuente ni una barra de navegación inferior.
- **Don't** cerrar sola una ventana de logro o aviso.
- **Don't** estirar las fotos del móvil a todo el ancho del PC.
