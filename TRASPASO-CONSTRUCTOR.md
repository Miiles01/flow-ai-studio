# Traspaso: constructor de páginas de Miiles (actualización rápida)

Documento para la IA que sigue con este trabajo. Léelo completo antes de tocar código.
Fecha del traspaso: 2026-12-15. Último commit al escribirlo: `437519c` (ver `git log`).

---

## 1. Con quién trabajas y cómo

- **Manuel** (dueño de Miiles). Escribe en español; respóndele en español, claro y sin jerga.
- **Corrige su inglés**: cuando escriba algo en inglés (o pregunte cómo se dice algo), al final de tu respuesta pon
  la forma nativa ("English tip: …").
- Habla por voz a veces: sus mensajes pueden venir sin puntuación o con palabras repetidas. Interpreta la intención.
- **Estilo de UI de Miiles**: sin sombras (nunca `shadow`), borde gris `#E5E7EB` y fondo blanco. Pastillas redondas.
  Iconos de `lucide-react`. Botón principal negro con texto blanco.
- **Nunca** marcas de agua ni "Hecho con Miiles" en portafolios de creadoras.
- **No hagas push ni publiques sin que él lo diga.** Esta rama NO se ha subido. Commits sí, en cada cambio terminado.
- **Nunca pidas, busques ni repitas contraseñas.** Para probar, Manuel inicia sesión él mismo con la cuenta de prueba.
- Verifica tú mismo en el navegador antes de decir que algo funciona (capturas, `javascript_tool`), y dile qué
  probaste y qué no.
- Cuando pide algo ambiguo, interpreta lo más razonable, hazlo y dile qué entendiste. Si no estás seguro de algo que
  cambia mucho el resultado, pregunta una sola cosa.

## 2. Dónde está el código

| Qué | Dónde |
|---|---|
| Repo (app miiles.app, se publica desde Lovable) | `flow-ai-studio` |
| **Worktree de este trabajo** | `~/Code/miiles-constructor-rapido` |
| Rama | `constructor-rapido` (salió de `origin/main` en `1d18a9a`), **sin push** |
| Servidor | config `constructor-rapido` en el `launch.json` de la sesión → `http://localhost:5203` (`npm run dev -- --port 5203 --strictPort`) |
| `node_modules` | enlace simbólico al del boceto (`~/Code/miiles-constructor-boceto/node_modules`) |
| Ruta en la app | `/constructor` (protegida; `<Constructor modo="app" />`). `/constructor?plantilla=N` abre con las secciones de la plantilla N |
| Plantillas originales | `~/Code/miiles-briefs/public/ugc-vN` (son las de `wearemiiles.com/ugc-vN`) |

Otros proyectos relacionados (no los toques salvo que te lo pida):
- Boceto viejo: `~/Code/miiles-constructor-boceto`, rama `boceto-constructor`, puerto 5201. Ahí hay cambios sin commit
  de otra persona (el diseñador de secciones). **No los toques.**
- Diseñador de secciones: `~/Code/miiles-secciones`, rama `secciones`, puerto 5202.

Para probar: abre `http://localhost:5203/constructor?plantilla=22` (Sunny). Si pide sesión, pídele a Manuel que
inicie sesión con la cuenta de prueba (tú no escribes la contraseña).

## 3. Archivos clave

- `src/pages/ConstructorDemo.tsx` — el constructor completo (archivo grande). `modo="app"` = versión de la app.
- `src/components/PlantillaViva.tsx` — muestra una sección real de una plantilla en un iframe y le aplica la marca,
  tipografía por nivel, textos editados y **colores propios de la sección** (`colores`, `cssColores`, `botonesDe`,
  `ponerComentariosEditar`).
- `src/lib/ventanaSeccion.ts` — **reglas para que las secciones se vean como en la original** (ventana espejo).
- `src/lib/REGLAS-SECCIONES.md` — **las 13 reglas explicadas. Léelas.**
- `src/lib/nivelesTexto.ts` — clasifica textos en H1/H2/H3/P/botón para la tipografía por nivel.
- `src/pages/constructorCatalogo.ts` + `src/data/secciones-generadas.json` — catálogo de secciones (158 generadas + BASE).
- `scripts/capturar-secciones.mjs` — parte plantillas en secciones y saca capturas (Chrome headless por CDP).
- `src/pages/StudioTemplate.tsx` (botón Personalizar), `src/pages/Dashboard.tsx` ("Crea una página" → /constructor),
  `src/App.tsx` y `src/lib/routeLoaders.ts` (ruta).
- `public/constructor-demo/plantillas/ugc-vN` → **enlaces simbólicos** a `miiles-briefs/public/ugc-vN`.
- `public/ugc-v2`, `public/ugc-v13` → enlaces para plantillas que piden sus archivos con ruta absoluta.

## 4. Qué tiene hoy el constructor (todo probado en localhost:5203)

**Entrada**
- Elegir plantilla: título "Crea una estrategia de portafolio", "Empezar en blanco" centrado, 24 plantillas con video
  al pasar el mouse. El loader "Armando tu portafolio con…" está **apagado** (`LOADER_ARMANDO = false`).
- Página en blanco = sección en blanco con un + (círculo gris claro, + negro) que abre Secciones.

**Encabezado**
- Volver, nombre del proyecto, **deshacer / rehacer** (historial solo en memoria, máx. 50 pasos, cambios en < 0.7 s
  cuentan como uno, atajos ⌘Z / ⇧⌘Z / Ctrl+Y; dentro de un input se deja el deshacer del navegador), computadora /
  celular, Publicar, ajustes. Vista previa desactivada (`{false && …}`).

**Panel izquierdo** (empieza cerrado, se abre con animación suave)
- **Secciones**: categorías sin borde (gris solo al pasar el mouse), cuadrícula de 3 sin títulos.
- **Páginas**: plantillas con video al pasar el mouse. Al tocar una sale un menú: **Agregar al final**,
  **Reemplazar todo**, **Ver la página** (sin subtítulos).
- **Marca** (estilo Canva): vista previa animada de colores; Colores (hasta 5) y Tipografía por nivel
  (H1 títulos, H2 subtítulos, H3 encabezados, P descripciones, Botón). Con 2 colores la vista previa es un bloque arriba
  a la derecha.

**Lienzo (centro)**
- Muestra **la página completa** (todas las secciones una debajo de otra). El dock de abajo (tipo Mac) sigue al scroll
  y al tocar una hoja te lleva a su sección.
- **Smooth scroll** propio (se apaga en Editar de la portada; viene activado).
- **Transiciones** por sección ("Cómo entra esta sección"): Normal, Se encima, Desvanecer, **Se revela** (parallax fijo,
  sacado de Sunny; la sección `v22-4` lo trae por defecto vía `TRANSICION_ORIGINAL`). Al elegir una se reproduce una demo.
- Al pasar el cursor sobre la página aparecen: **Copiar** (icono, arriba a la izquierda) y la barra de la derecha
  (**Editar**, subir, bajar, **recargar sección**, duplicar, quitar). La barra lleva `z-40` para quedar sobre las capas.
- **Copiar para tu IA**: abre un panel corto a la derecha (como Editar) con logos Claude/ChatGPT/Gemini, vista previa del
  código de la sección y "Copiar esta sección" (prompt + HTML). Sigue a la sección en pantalla. Lo copiado lleva la
  instrucción EDITAR, los colores de la sección en palabras y HEX y el HTML con un `<style>` de colores y comentarios
  `<!-- EDITAR: … -->` antes de títulos, textos, fotos, logos y botones (los repetidos seguidos, como logos, llevan uno).
- **Editar**: panel derecho **solo de colores** (ver `PLAN-EDITAR-COLORES.md`). Arriba: **Copiar** (abre «Copiar para tu
  IA» y cierra Editar) y **Listo**. Debajo: **Colores** (Fondo · Acentos solo si la plantilla tiene variables · Botones
  solo si hay botones reales), **Botones de esta sección** (si hay más de uno, uno por botón) y **Cómo entra esta
  sección**; en la portada además el interruptor de Smooth scroll. Cada fila: círculos de los colores de la marca, blanco,
  negro y «sin cambio». Ya no se editan textos, marcas ni fotos. Los colores se guardan en `hoja.colores`
  (`{ fondo, acento, botones, boton: { i: color } }`), entran en deshacer/rehacer y en el guardado de proyectos.

**Publicar**: dos pantallas (elige Claude/ChatGPT/Gemini → descarga zip, súbelo, pega el prompt). `miiles.json` lleva los
`colores` y `colores_texto` de cada sección y `LEEME.txt` la instrucción EDITAR y la lista de colores. El zip y el prompt de
copiar dicen que la página va **sin loader** por ahora.

## 5. Aprendizajes importantes (no los repitas como errores)

1. **Cada sección es una ventana espejo de la página original**, no una copia (ver `REGLAS-SECCIONES.md`). Antes se
   mostraban congeladas y recortadas; los pines, parallax y animaciones con scroll no funcionaban.
2. **Espacio al final del documento** de la plantilla: sin él, las últimas secciones (contacto, pie) no suben y se ve
   duplicado lo de arriba (pasó en Velvet).
3. **Bloques de adentro llevan su espacio**: si el selector es un `div` dentro de una `section`, se incluye el relleno
   del padre o medio hueco con el vecino (pasó con el carrusel de Muse: se cortaba el margen de arriba).
4. **Nunca `overflow: hidden` en `html`/`body`** de la plantilla: rompe `position: sticky` (el círculo de Velvet se iba y
   quedaba negro). Usar `overflow-x: clip`.
5. **Rutas absolutas**: Minimalist (v2, Next.js) pide `/ugc-v2/_next/...`; sin `public/ugc-v2` sale en blanco.
   Solo v2 y v13 lo necesitan.
6. **Loaders ocultos** dentro del constructor: `.loader`, `.preloader`, `.star-intro` (Stella), `.has-intro .intro`
   (v19, además se quita la clase `has-intro`). Plantillas con loader: 4, 5, 6, 7, 8, 14, 19, 23. Stella tarda ~4 s en
   mostrar el texto del hero porque su animación espera al intro (aceptado).
7. **Lo fijo de la plantilla**: fuera de la sección se oculta (si no, se cuela encima: pasó con la foto de las cabras de
   Sunny tapando "Sobre mí"); dentro, se vuelve parte de la sección.
8. **Smooth scroll**: si algo externo mueve el scroll (dock, teclado), la animación se suelta; si no, pelea y regresa el
   scroll a una posición vieja.
9. **Transformaciones viejas**: la regla de "Se revela" para secciones sin iframe no debe aplicarse a las de plantilla
   (dejaba la foto en blanco); si ya existe `[data-ventana]` se limpia el transform.
10. La fuente H1 se colaba a las descripciones por las variables `:root`; las variables generales solo toman la fuente
    general y cada nivel va por su regla.
11. Si el lienzo se ve angosto (panel lateral o Editar abiertos), las secciones se ven más chicas: no es un error.

## 6. Cómo verificar (herramientas que ya funcionan)

- Navegador del panel (`mcp__Claude_Browser__*`), pestaña con la sesión de prueba ya iniciada.
- **Chequeo de desfase de ventanas** (pegar en `javascript_tool` en `/constructor?plantilla=N`): recorre cada sección
  en 3 puntos y mide si la sección del iframe está donde debe. En las 5 revisadas (2, 5, 9, 16, 22) dio 0 errores en
  311 pruebas. Script: `scripts/chequear-ventanas.js` (devuelve `{pruebas, malos}`; `malos` vacío = bien).
- Capturas directas de una plantilla con Chrome headless:
  `"$HOME/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing" --headless=new --window-size=1440,900 --virtual-time-budget=8000 --screenshot=out.png http://localhost:5203/constructor-demo/plantillas/ugc-vN/index.html`
  (en zsh usa `bash -c` para los bucles).
- `npx tsc --noEmit -p tsconfig.app.json` para tipos (tarda ~1 min).

## 7. Pendientes (en orden sugerido)

1. **Hecho:** revisión de las 16 plantillas nuevas con `scripts/chequear-ventanas.js` (reglas 11 y 12 en
   `REGLAS-SECCIONES.md`; commits 5ee0a44 y 825fe8e). Quedan sin cerrar: Aura 13 (29–72 px en una hoja, sin causa
   clara), Scarlet 4 y Peek 26 (desfase residual del suavizado de ScrollSmoother dentro del iframe, no es maquetación) y
   Bloom 25 (secciones sticky: el chequeo las marca, se ajustó el script de revisión para tratarlas como fijas).
2. **Hecho:** capturas de Minimalist (v02-*.jpg) regeneradas.
3. **Fallo en celular:** en Sunny 22 la primera sección sale en blanco en vista celular. Su selector de escritorio
   (`body > main:nth-child(4) > div:nth-child(1)`, un `pin-spacer` de GSAP) no existe a 390 px; ahí es `SECTION.pf`.
   Regla sugerida: si el selector no existe en celular, usar el bloque de nivel superior con el mismo índice.
4. **Hecho:** Editar es solo de colores y Copiar/Publicar llevan colores e instrucciones EDITAR (ver sección 4 y
   `PLAN-EDITAR-COLORES.md`). Probado con el script `.rev/` en 16, 22 y 2 (capturas y textos en `/tmp/rev/`).
5. `scripts/chequear-ventanas.js` no contempla secciones sticky como «fijas»; el script `.rev/audita.mjs` sí las excluye.
6. **Antes del lanzamiento**: copiar las carpetas de plantillas al proyecto (hoy son enlaces simbólicos a
   `miiles-briefs`, incluidos `public/ugc-v2` y `public/ugc-v13`), probar en celular con la ventana espejo y revisar el
   peso: hay un iframe por sección. La sección `v22-4` está catalogada como "Trabajos"; debería ser una foto a pantalla
   completa (no existe el tipo "Foto" aún).
7. Push de `constructor-rapido` y publicar en Lovable **solo cuando Manuel lo diga**.
8. Más adelante (Manuel lo pidió así): volver a prender los loaders (`LOADER_ARMANDO`, CSS de loaders en
   `PlantillaViva.tsx`, frases del zip y del prompt) y la Vista previa.
9. Carpeta `revision-plantillas/` y `.rev/` sin commit; se pueden borrar o dejar fuera.

Pendientes viejos de otros temas (no urgentes): URL del video demo del plugin de ChatGPT; ofertas sin respuesta de
respaldo de borradores/BD y de aplicar el layout de 2 colores en el boceto.
