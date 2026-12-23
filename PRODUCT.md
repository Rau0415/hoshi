# Product

<!-- impeccable:product-schema 1 -->

> Resumen de producto de Hoshi. La especificación completa (funciones, datos y estilo de cada apartado) está en `CLAUDE.md`; si algo no coincide, manda `CLAUDE.md`, salvo en lo marcado aquí como decisión del usuario del 2026-12-23.

## Platform

web

## Users

Un único usuario: su propio autor. No hay cuentas, ni otros usuarios previstos.

- **En el iPhone** (iPhone 15 Plus, instalada como PWA): apunta cosas durante el día, como un entreno, un gasto, una misión, un episodio, un link o una canción.
- **En el PC** (navegador, desde 1000 px de ancho): consulta y apunta con más espacio, con teclado y ratón.

**iPhone y PC importan por igual** (decisión del usuario, 2026-12-23): toda mejora debe cuidar los dos.

## Product Purpose

Reunir en una sola app lo que el usuario lleva a diario: entrenos, animes, hábitos, enlaces, música, gastos y fechas.

**Lo primero es que motive** (decisión del usuario, 2026-12-23): que dé ganas de abrirla y de seguir, con rachas, rangos, logros y ambiente, aunque a veces cueste algún toque más. Funciona si el usuario la abre cada día por gusto.

## Positioning

Una app personal en la que cada apartado vive en el mundo de un anime que le gusta al usuario, y en la que sus hábitos reales (misiones, retos, entrenos y marcas) se convierten en experiencia, niveles y rangos. Los datos son suyos: están en sus dispositivos y en su propio PC.

## Operating Context

- Se abre en **Inicio**, un mosaico con una tarjeta por apartado y un dato vivo en cada una. En el PC hay además un menú lateral.
- **Rutina diaria:** marcar misiones, agua y sueño, apuntar el entreno y los gastos, sumar episodios.
- **De vez en cuando:** marcas del Gym, retos, suscripciones, cumpleaños y eventos, links y canciones por ver o escuchar.
- Se usa a menudo sin conexión o con el PC apagado; los cambios se sincronizan después.

## Capabilities and Constraints

- **Apartados:** Gym, Anime, Sistema, Links, Música, Economía, Calendario, Ideas y Ajustes.
- **Local primero:** los datos se guardan en cada dispositivo y ninguna acción espera al servidor. Hoshi Server (en el PC, por Tailscale) solo sincroniza, y es opcional.
- **Sin coste:** GitHub Pages y herramientas gratuitas. Sin servicios de pago ni almacenamiento de datos en servicios ajenos.
- **Sin notificaciones push** y sin sincronizar con la app cerrada (límite de iOS).
- **Idioma y formatos:** español (`es-ES`), kg, euros y semana que empieza en lunes.
- **Términos propios:** Sistema, misión, reto, racha, rango (E a S), marca, carta, Libro, "LUCK: 1%".
- Ya existe un stack (React, Vite, Dexie, CSS Modules) y no se cambia.

## Brand Commitments

- **Nombre:** Hoshi (星, "estrella").
- **Un anime o personaje distinto para cada apartado**, con sus imágenes, sus colores y su lema. Es lo que da identidad a la app.
- **Todo se puede cambiar, si es para mejor** (decisión del usuario, 2026-12-23): imágenes, textos, animaciones y navegación incluidos. Condición: **guardar antes la versión anterior** (etiqueta de Git) para poder volver si lo nuevo no convence.

## Evidence on Hand

- Imágenes elegidas por el usuario en `src/modules/*/assets/`, e icono en `public/icon.png`.
- Versiones guardadas en Git: `inicio-mosaico-v1` y `antes-hoshi-server`.
- No hay métricas de uso, opiniones de otras personas ni casos de éxito: no inventarlos.

## Product Principles

1. **Que motive.** Si dos mejoras chocan, gana la que dé más ganas de volver.
2. **Cada apartado, su mundo; la app, una sola.** Cambia el ambiente, no la forma de usarla.
3. **iPhone y PC, los dos bien.** Ninguna mejora se da por terminada si empeora uno de ellos.
4. **Nunca depender de la conexión.** Apuntar algo funciona siempre y al momento.
5. **Atreverse, pero poder volver.** Se puede cambiar todo si antes se guarda lo que había.

## Accessibility & Inclusion

- Respetar `prefers-reduced-motion` en todas las animaciones.
- Botones fáciles de pulsar: 44×44 px como mínimo. Si por diseño el botón se ve más pequeño, su zona táctil debe ser mayor que lo que se ve.
- No hay otras necesidades ni una norma concreta definidas.
