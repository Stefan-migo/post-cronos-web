# Post-Cronos · feedback ronda 1 (Post-Cronos People)

Rediseño tipográfico y del hero según el último feedback de marca: Sol Pro como única familia,
favicons negros, headers de sección sin numeración ni etiqueta, y hero reconstruido sobre el
cielo estrellado con el casco nuevo.

## Specs

**S1** «Utilizar fuente Sol Pro de adobe fonts. <link rel="stylesheet" href="https://use.typekit.net/yna4ofx.css">»
Decisión del usuario: Sol Pro reemplaza *toda* la tipografía (titulares y cuerpo). El pack de
Adobe solo publica `sol-pro` en 400 y 700, normal e itálica.

**S2** «utilizar el favicon correcto monocromo negro (D:\proyect\Post-CronosWeb\output\postcronos-logo-pack\favicon)»
Se usa la familia `favicon-negro-transparente` (monocromo negro sobre transparente).

**S3** «a cada seccion (de la landing page y tambien paginas accesorias) quitar el numero en el header y el texto.
(no vamos a enumerar las secciones esto tiene que ser system desing)»
Decisión del usuario: se quita el número **y** la etiqueta; en el header queda solo el título
(y el lede cuando existe).

**S4** «Utilizar como fondo el archivo index (recreacion de la imagen en codigo con tilt de estrellas)»
Archivo base: `public/hero/cielo.html` (imagen embebida + canvas que detecta estrellas y las hace
titilar). Se porta a un componente cliente, con la imagen extraída a un asset optimizado.

**S5** «utilizar el isotipo del logo de postcronos plano, sin trazo (con opacidad)»
Origen: `output/postcronos-logo-pack/isotipo/blanco-transparente/`.

**S6** «Cambiar a casco con elementos adentro» + «cambiar el casco de lado mover a la izquierda.»
El asset ya está en `public/hero/casco.png` (reemplazo en curso). El casco pasa al lado izquierdo.

**S7** «Cambiar logotipo por el oficial (D:\proyect\Post-CronosWeb\output\postcronos-logo-pack\logotipo-con-detalle\blanco-transparente)»

**S8** «Quitar texto del hero section (titulo, subtitulo, CTAs)»
El `<h1>` se conserva en `sr-only` para no perder el encabezado accesible y el SEO.

**S9** «Agregar logos de cabustra - horafrench (D:\proyect\Post-CronosWeb\public\brand)»

## Tasks

| ID | Specs | Ruta | Commit |
| --- | --- | --- | --- |
| T1 | S1, S2 | tokens de diseño: Sol Pro vía Typekit + favicon negro monocromo | — |
| T2 | S3 | sistema de headers sin número ni etiqueta en todas las páginas | — |
| T3 | S4, S5, S7 | hero: fondo estrellado, isotipo plano, logotipo oficial | — |
| T4 | S6, S8, S9 | hero: casco a la izquierda, sin texto, logos de aliados | — |
| T5 | todas | verificación: typecheck, tests, build y revisión visual | — |

## Log

**L1** (pedido original, verbatim)
> Gral:
> - Utilizar fuente Sol Pro de adobe fonts.  <link rel="stylesheet" href="https://use.typekit.net/yna4ofx.css">
> - utilizar el favicon correcto monocromo negro (D:\proyect\Post-CronosWeb\output\postcronos-logo-pack\favicon)
> - a cada seccion (de la landing page y tambien paginas accesorias) quitar el numero en el header y el texto. (no vamos a enumerar las secciones esto tiene que ser system desing)
>
> HeroSection
> - Utilizar como fondo el archivo index (recreacion de la imagen en codigo con tilt de estrellas)
> - utilizar el isotipo del logo de postcronos plano, sin trazo (con opacidad). D:\proyect\Post-CronosWeb\output\postcronos-logo-pack\isotipo\blanco-transparente
> - Cambiar a casco con elementos adentro [Image #1]
> - cambiar el casco de lado mover a la izquierda.
> - Cambiar logotipo por el oficial (D:\proyect\Post-CronosWeb\output\postcronos-logo-pack\logotipo-con-detalle\blanco-transparente)
> - Quitar texto del hero section (titulo, subtitulo, CTAs)
> - Agregar logos de cabustra - horafrench (D:\proyect\Post-CronosWeb\public\brand)

**L2** (decisión) Headers: «Número y etiqueta» — «01 · Qué es» pasa a mostrar solo el título.

**L3** (decisión) Tipografía: «Todo el sitio en Sol Pro».

**L4** (evidencia) `use.typekit.net/yna4ofx.css` publica `font-family:"sol-pro"` con 400 y 700,
normal e itálica. No hay pesos display/intermedios.

**L5** (evidencia) `public/hero/cielo.html` = 1 `<img>` con un PNG embebido en base64 (1086×1448) más
un `<canvas>` que muestrea el brillo de la imagen, detecta picos locales (estrellas) y dibuja
92 pulsos de glow. Sin tilt/parallax real en el archivo.

**L8** (feedback ronda 2, verbatim)
> ¿Qué cosa que veo en el hero section hay que sacar el de luz que va desde el casco hacia el lobo, al logotipo. Después el casco hay que hacerlo más pequeño. Está muy grande. Y entre el casco y el logotipo debería estar una oposición como en diagonal. O sea, el casco debería estar posicionado más en la izquierda, abajo a la izquierda, y el logo debería estar posicionado hacia la derecha, arriba a la derecha. Eso, el logo hacerlo más pequeño. Quiero probar con el logo que tiene la raíz también. Así que el casco, perdón, el casco que tiene la raíz. Así que la próxima versión o la próxima iteración tiene que ser con casco raíz, pero lo mismo, que esté un poco más pequeño y que esté hacia abajo a la izquierda. Después el isotipo que está con transparencia como background junto con el cielo estrellado tiene que ser más grande. Tiene que estar colapsado. No, no colapsado, sino que expandido. [...] no importa que el isotipo quede cortado. de hecho debe ser asi, se debe ver solo la mitad superior del isotipo utilizando gran parte de la viewport, o sea hay que aumentar la escala del isotipo hasta lograr ese efecto.
> el background de cielo estrellado quedo bastante bien y se ve el tilt. pero pareciera que aun tiene algo de la otra imagen por que no se ve en buena calidad se ve como si estuviera levemente pixelado o blureado por calidad de imagen. pero es un archivo html. puedes averiguar eso?

**L9** (diagnóstico de la calidad del fondo) El `cielo.html` no es vectorial: contiene una sola `<img>`
con un PNG **1086×1448** embebido en base64 (eso explica los 2,7 MB del archivo). El hero mide ~1886 px
de ancho (y 2× en pantallas retina), así que el navegador estiraba esa imagen 1,7×–3,5×: de ahí el
pixelado. No queda ninguna imagen vieja en el render — `campo-estrellado.jpg` (4032×3024) es otra foto
distinta y está sin referencias. `docs/cielo-estrellado-variante.png` es el mismo archivo 1086×1448
(mismo sha256), así que no hay fuente mayor en el repo.
Mitigación aplicada: upscale Lanczos a 1620×2160 + unsharp suave (radio 1.6, 55 %) y JPEG q90
progresivo → 541 KB. Ahora el navegador casi no escala. El techo lo pone la fuente original.

**L10** (implementación ronda 2) Se eliminó el haz (`BeamLayer`) junto con la medición visor→marca.
Composición: logotipo arriba a la derecha (`md:w-[min(24vw,18rem)]`), casco con raíz
(`casco-transparente.png`, 1050×1464) abajo a la izquierda (`md:w-[min(26vw,20rem)]`) y aliados abajo
a la derecha. El isotipo plano pasó a `h-[150vh]` / `md:h-[168vh]` con `-translate-y-[7%]`, así que
solo se ve su mitad superior, cortado a propósito.


**L6** (implementación) Assets preparados:
- `public/hero/cielo-estrellado.jpg` — PNG embebido extraído y recomprimido a 222 KB (era 2,03 MB).
- `public/brand/isotipo-plano-blanco.svg` y `public/brand/logotipo-oficial-blanco.svg` — vectores del pack.
- `src/app/favicon.ico`, `icon.svg`, `apple-icon.png` — set `favicon-negro-transparente`.
- `src/components/hero/star-sky.tsx` — port del canvas, con detección a 480 px de lado, coordenadas
  normalizadas reproyectadas con la misma matemática que `background-size: cover`, y sin animación
  bajo `prefers-reduced-motion` ni en pestaña oculta.

**L7** (verificación observada)
- `npx tsc --noEmit` → 0 errores.
- `npm run test` → 74/74 tests, 10 archivos.
- `npm run build` → compila, 13 rutas; `/icon.svg` y `/apple-icon.png` se emiten como rutas propias.
- Navegador: `getComputedStyle(body).fontFamily` = `sol-pro, …`; `document.fonts.check('700 2rem "sol-pro"')` = true.
- Navegador: headers de landing sin «01»/etiqueta (`Post-Cronos | Tres salas, un loop | Escuadrona |
  Cartas desde 2060 | Prensa, sponsors y colaboraciones`), escuadrona sin «01/03», newsletter sin «—».
- Navegador: `/favicon.ico` 200 (16 KB), `/icon.svg` 200 con 6 `fill="#000000"`, `/apple-icon.png` 200.
- Navegador: canvas del hero con píxeles pintados (twinkle activo) y `mix-blend-mode: screen`.
- `gentle_review assess` → risk medium, `nativeRisk: unassessable` (requiere declarar los archivos sin
  trackear), `writerSelfVerification: true`, sin verificador independiente, sin `reviewDue`.

