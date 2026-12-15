# Plan: «Editar» pasa a ser solo de colores

Para la IA que lo implemente. Lee antes `TRASPASO-CONSTRUCTOR.md` y `src/lib/REGLAS-SECCIONES.md`.
Este plan ya está probado contra las plantillas reales (ver «Datos medidos»): síguelo en orden.

## Qué quiere Manuel

- En el constructor **ya no se editan textos ni imágenes**. Eso lo hará después la IA de cada persona
  (Claude, ChatGPT o Gemini) cuando reciba la sección.
- **Editar** = solo colores de esa sección, con los colores de su marca:
  1. **Fondo** de la sección
  2. **Acentos** (palabras resaltadas, íconos, líneas, etiquetas: lo que la plantilla pinta con su color de marca)
  3. **Botones** (todos los de la sección)
  4. **Un botón en particular**
- Arriba del panel Editar va el botón **Copiar**. Abre el panel «Copiar para tu IA» que ya existe.
- Lo copiado (y el zip de Publicar) lleva **los colores elegidos** y, en el código, **marcas de qué contenido hay que
  personalizar**. Así la IA que lo reciba le pregunta a la persona qué texto, foto o enlace poner.

Fuera de alcance: cambiar el color del texto, cambiar fuentes por sección y editar textos. Si Manuel lo pide después,
se agrega.

## Datos medidos en las plantillas (16 con secciones generadas, 158 secciones)

- **Fondo**: casi ninguna sección tiene fondo propio. Lo heredan de un contenedor (hasta 3 niveles arriba) o del
  `body`. Algunas tienen degradado (Sunny encadena degradados). ⇒ El color de fondo se pinta en la propia sección con
  `background` (no `background-color`, para tapar degradados). Los hijos (fotos, videos) quedan encima.
- **Botones**: buscar `button, [role=button], .btn, .button, a` da hasta 11 por sección (enlaces, tarjetas, redes).
  ⇒ Usar este filtro, que en la prueba dio solo los botones reales:
  - fuera de `nav`
  - texto de 1 a 40 caracteres
  - visible, con alto entre 28 y 90 px
  - con caja: fondo no transparente **o** borde mayor a 0
  - sin `img` ni `video` adentro
  - que no esté dentro de otro botón

  Ejemplos: Velvet `«Escríbeme por WhatsApp», «Copiar correo»`; Stella `«Ver mi trabajo», «Contáctame»`.
  Algunos botones repiten su texto para la animación (`«ContáctameContáctame»` en Muse). ⇒ Para el nombre usa
  `aria-label`, o el texto del primer hijo, o el texto partido a la mitad si se repite exacto.
- **Acentos**: cada plantilla ya tiene sus variables de color mapeadas en `VARIABLES` de `PlantillaViva.tsx` (por
  ejemplo, v16 `--brand`/`--pink`, v22 `--yellow`, v26 `--accent` en HSL). Las variables CSS se heredan. ⇒ Para cambiar
  acentos solo en una sección, se vuelven a declarar **en el elemento de la sección** con el color nuevo
  (`VARIABLES[carpeta](color, [])`). Plantillas en blanco y negro sin variables (v2 Minimalist, v3, v13): **no muestres la
  fila Acentos**.
  Riesgo: si una plantilla calcula otra variable en `:root` a partir del acento (con `color-mix`, por ejemplo), esa no
  cambia. Si pasa, agrega la variable derivada al mapa de esa plantilla.

## Diseño técnico

### Datos (`ConstructorDemo.tsx`)
```ts
type ColoresHoja = { fondo?: string; acento?: string; botones?: string; boton?: Record<number, string> };
type Hoja = { …; colores?: ColoresHoja };
```
- Vacío = como venga de la plantilla y la marca.
- Agrégalo a `HojaGuardada` / `guardarHoja` y a la carga de proyectos.
- El historial (deshacer/rehacer) ya guarda `hojas`: con usar `editar({ colores })` queda incluido.
- `t`, `x` y `campos` se quedan en el tipo para que carguen los proyectos viejos. Simplemente ya no se editan.

### Aplicar en vivo (`PlantillaViva.tsx`)
- Nueva prop `colores?: ColoresHoja`.
- Un efecto que escribe `<style id="miiles-colores">` en el iframe, con el selector de la sección como alcance:
  - `fondo`: `${sel}{background:${fondo}!important}`.
    Para bloques de adentro (regla 9: la ventana incluye espacio alrededor) pinta también ese espacio con un
    `::before` absoluto que salga lo mismo que mide la zona (usa `zonaSeccion`), con `z-index:-1` y `isolation:isolate`
    en la sección.
  - `acento`: `${sel}{${variables de VARIABLES[carpeta](acento, [])}}`.
  - `botones` y `boton[i]`: primero marca los botones reales con `data-miiles-boton="0..n"` (filtro de arriba). Luego:
    `${sel} [data-miiles-boton]{background:X!important;border-color:X!important;color:${contraste(X)}!important}`.
    El de un botón en particular usa `[data-miiles-boton="i"]` y va después, para que gane.
  - `contraste(hex)`: texto `#111` o `#fff` según la luminancia.
- Exporta una función `botonesDe(doc, selector)` que devuelva `[{ i, nombre }]` para el panel. Llámala cuando la sección
  esté `listo` y pásala al padre con un callback `onBotones`, igual que `onDisponibles`.
- Las secciones dibujadas por Miiles (`Bloque`, sin iframe): aplica el fondo al contenedor de la hoja y los botones por
  `Ctx`. Si no da, que el panel solo muestre Fondo para esas secciones.
- Agrega en `REGLAS-SECCIONES.md` la regla 11 (colores por sección: alcance por selector, variables locales,
  marca de botones).

### Panel Editar (nuevo)
- Encabezado: «Sección N · Tipo» y el nombre. A la derecha: **Copiar** (ícono `Copy`; abre el panel de copiar y cierra
  Editar) y **Listo**.
- Quita: campos de texto, nota de fotos, aviso de «solo imágenes».
- **Colores**, filas sin fondo gris (como Marca):
  - Fondo · Acentos (solo si la plantilla tiene variables) · Botones (solo si hay botones).
  - Cada fila: círculos de 28 px con `coloresMarca` + blanco + negro, y un círculo «sin cambio» (blanco con diagonal)
    para volver a la plantilla. El elegido lleva un anillo negro de 2 px.
- **Botones de esta sección** (si hay más de uno): una fila por botón con su nombre (`«Contáctame»`) y los mismos
  círculos.
- **Cómo entra esta sección** (como hoy) y, en la portada, **Smooth scroll** (como hoy).
- Estilo Miiles: sin sombras, borde `#E5E7EB`, blanco.

### Copiar para tu IA y Publicar
- `promptSeccion(h)`:
  - quita «Mis textos»
  - agrega los colores de la sección en palabras y en HEX, por ejemplo:
    `Colores de esta sección: fondo #F0E241 · acentos #4059F1 · botones #000000 · botón «Contáctame» #4059F1.`
  - agrega al inicio la instrucción para la IA que lo recibe:
    > Antes de armar esta sección, pregúntale a la persona qué poner en cada parte marcada con EDITAR (textos, fotos,
    > videos, logos y enlaces). No inventes datos ni uses las fotos de ejemplo. Respeta los colores, el diseño y las
    > animaciones.
- `codigoDe(h)`, sobre el HTML que ya obtiene (`DOMParser`):
  - pon un `<style>` al inicio con los mismos colores que se ven en vivo (reusa la función que arma el CSS).
  - inserta comentarios antes de cada parte personalizable:
    - `h1–h3`: `<!-- EDITAR: título. Pregunta qué quiere decir aquí. -->`
    - `p`: `<!-- EDITAR: texto. -->` (solo si tiene más de 3 palabras)
    - `img`, `picture`, `video`: `<!-- EDITAR: foto o video de la persona; no uses este. -->`
    - botones reales: `<!-- EDITAR: botón «Contáctame». Pregunta a dónde lleva (WhatsApp, correo, enlace). -->`
    - logos (`img` dentro de marcas, `svg` con `aria-label`): `<!-- EDITAR: logo de una marca con la que trabajó. -->`
  - no metas un comentario dentro de un `svg`. Junta los repetidos seguidos (una cuadrícula de 12 logos lleva un solo
    comentario).
- **Zip de Publicar**: en `miiles.json`, cada sección lleva `colores`. En `LEEME.txt` van la misma instrucción EDITAR y la
  lista de colores.

## Orden de trabajo (un commit por paso)

1. **Datos + CSS en vivo** (tipo `colores`, `PlantillaViva` con la prop y el `<style>`, marca de botones, `botonesDe`).
   Pruébalo primero desde la consola, poniendo `colores` a mano en una hoja, en las plantillas 22, 16 y 2.
2. **Panel Editar nuevo** (sin textos, con Colores, Botones de esta sección y Copiar arriba).
3. **Botón individual** (lista de botones desde el iframe y color por botón).
4. **Copiar y Publicar** (colores, instrucción EDITAR y comentarios en el código, zip).
5. **Limpieza**: quita lo que ya no use nadie (UI de campos de texto). No borres `CAMPOS`, `camposDe` ni la aplicación de
   textos en `PlantillaViva` sin confirmar con `grep` que nada más los usa; si dudas, déjalos y anótalo.
6. **Verificación completa** (abajo) y actualización de `TRASPASO-CONSTRUCTOR.md` y `REGLAS-SECCIONES.md`.

## Verificación (con capturas)

Matriz mínima, elegida por lo que tiene de difícil cada una:

| Plantilla | Por qué |
|---|---|
| 22 Sunny | fondos con degradado encadenado y la sección «Se revela» |
| 16 Velvet | botones de contacto y «Lo quiero» repetidos; sticky |
| 9 Muse | botón con texto repetido; bloque de adentro (carrusel) |
| 2 Minimalist | blanco y negro: no debe salir la fila Acentos |
| 26 Peek | React, acento en HSL |
| una sección de Miiles (`Bloque`) | sin iframe |

En cada una:
1. Editar ya no muestra campos de texto; muestra Colores, Botones de esta sección (si aplica) y Cómo entra.
2. Fondo, Acentos y Botones cambian al instante y **solo** en esa sección (revisa la anterior y la siguiente).
3. Un botón individual cambia solo ese; «sin cambio» regresa el original. El texto del botón se lee (contraste).
4. Deshacer y rehacer funcionan con los colores. Recargar la sección conserva los colores.
5. Copiar desde Editar abre «Copiar para tu IA»; lo copiado trae los colores, la instrucción para la IA y los
   comentarios EDITAR.
6. `scripts/chequear-ventanas.js` sigue saliendo vacío en 22 y 16 (no rompiste las ventanas).

## Reglas de trabajo

- Español con Manuel; un commit por paso; **sin push ni Lovable** hasta que él lo diga.
- Nada de parches por plantilla. Si una plantilla necesita algo especial, que sea un dato en `VARIABLES` o en el
  catálogo, y explícalo en el commit.
- Si una decisión cambia mucho el resultado, pregúntale **una** cosa a Manuel.
- Al final entrégale: qué hiciste, capturas del panel nuevo, un ejemplo del texto copiado y lo que no pudiste verificar.
