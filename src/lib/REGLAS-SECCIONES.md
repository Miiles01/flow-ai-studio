# Reglas para pasar secciones de una plantilla al constructor

Cada sección del lienzo es una **ventana a la página original**, no una copia. El código está en
`src/lib/ventanaSeccion.ts` (lienzo) y `src/components/PlantillaViva.tsx` (iframe).

1. **Página completa, tamaño real.** La plantilla se abre entera en un iframe de 1280 px de ancho (390 px en celular)
   y del alto del lienzo. Así `vh`, `ScrollTrigger`, Lenis y los breakpoints funcionan igual que en la original.
2. **La ventana mide lo que mide la sección.** El alto se mide en vivo (no el de la captura) y se recorta lo demás.
3. **Espejo exacto del scroll.** Cada punto de la sección queda donde estaría en la página original: el iframe sigue al
   lienzo visible y su scroll = inicio de la sección + lo que el lienzo avanzó dentro de ella (también en negativo,
   cuando la sección va entrando por abajo). Pines, parallax, carruseles y animaciones ven el mismo scroll que en la
   original, así que se ven igual (márgenes incluidos).
4. **Siempre se puede llegar.** Al final del documento se agrega una pantalla de espacio para que las últimas secciones
   (contacto, pie) puedan subir hasta arriba. Sin esto se ve duplicado lo que hay encima.
5. **El inicio se mide en vivo.** Imágenes y animaciones de arriba lo mueven al cargar. Si la sección está fijada por
   GSAP (`pin`) se mide su `.pin-spacer`.
6. **Lo fijo que no es de la sección se oculta** (menú, loaders, fotos fijas de otras secciones). Lo fijo de la propia
   sección se vuelve parte de ella; su efecto lo hace la transición «Se revela».
7. **Sin loaders por ahora** (`.loader`, `.preloader`, `.star-intro`, `.has-intro .intro`): la página entra directo.
8. **Rutas absolutas.** Si la plantilla pide sus archivos como `/ugc-vN/...` (Next.js, por ejemplo), hace falta
   `public/ugc-vN` además de `public/constructor-demo/plantillas/ugc-vN`.
9. **Bloques de adentro llevan su espacio.** Lo ideal es que el selector tome la `section` completa (fondo y relleno).
   Si toma un bloque de adentro (por ejemplo `#trabajo > div:nth-child(3)`), la ventana incluye el espacio que lo rodea:
   el relleno del padre si es el primero o el último bloque, y la mitad del hueco con su vecino si no. Así no se corta
   el margen y dos bloques seguidos no repiten el espacio. Si la sección es más alta que una pantalla, está bien: la
   ventana la recorre.
10. **No romper `position: sticky`.** Lo que el constructor le inyecta a la plantilla nunca usa `overflow: hidden` en
    `html` o `body` (eso los vuelve contenedores de scroll y los elementos sticky dejan de pegarse, como el círculo que
    crece de Velvet). Para recortar lo que se sale de lado se usa `overflow-x: clip`.
11. **El inicio se mide por el diseño, no por el rectángulo en pantalla.** En las plantillas con GSAP
    ScrollSmoother (Gallery 3, Golden 25, Scarlet 4) todo el contenido se mueve con un `transform` que persigue el
    scroll con retraso. Si el inicio se mide con `getBoundingClientRect + scrollY`, cambia en cada cuadro y el
    scroll de la ventana nunca alcanza su sección (desfase de ~100 px; en Gallery fallaban 9 de 9 hojas). Se mide
    con la cadena de `offsetTop` (`zonaSeccion`), que no depende de transforms. El retraso propio de ScrollSmoother
    se ve como un seguimiento suave: con la ventana quieta el desfase vuelve a 0 en ~0,6 s.
12. **Lo fijo que ES la sección se deja fijo.** Si la sección misma está en `position: fixed` (el pie revelado de Studio 23,
    que aparece debajo del contenido), no se convierte en absoluto: se queda fijo dentro de su iframe, así la ventana lo
    trae desde abajo igual que la original (primero su parte de abajo) y nunca se ve una franja. Solo lo fijo que está
    *dentro* de una sección no fija se vuelve `absolute` (regla 6).
13. **Colores por sección sin tocar las demás.** Los colores propios de una sección (fondo, acentos, botones y un botón
    en particular) se aplican con un `<style id="miiles-colores">` dentro del iframe cuyo selector es el de la sección
    (`#contacto`, `body > main:nth-child(4) > div:nth-child(1)`…), así nada sale de esa sección. El fondo va con
    `background` (no `background-color`) para tapar degradados; en bloques de adentro se pinta además el espacio de la
    zona con un `::before` detrás (`z-index:-1` e `isolation:isolate`). Los acentos se declaran como variables en el
    elemento de la sección con `VARIABLES[carpeta](color, [])`; las plantillas en blanco y negro (2, 3, 13) no tienen
    variables y el panel no muestra la fila Acentos. Los botones reales se marcan con `data-miiles-boton="0..n"`
    (`botonesDe`): fuera de `nav`, texto de 1 a 40 caracteres, alto 28–90 px, con fondo o borde, sin `img`/`video`
    adentro y sin estar dentro de otro botón. El botón individual usa `[data-miiles-boton="i"]` y va después del color
    de todos, para ganar. El texto del botón cambia a `#111` o `#fff` según la luminancia (`contraste`).
    En las secciones de Miiles (`Bloque`, sin iframe) solo se cambia el fondo.
14. **Los colores parten de lo que la sección tiene** (`analizarSeccion` en `PlantillaViva.tsx`). Al cargar (y otra vez
    cuando la sección se mueve, con pausa, porque muchas cosas entran con animación) se analiza la sección como se ve:
    - **Fondo**: la capa que pinta el fondo visible es la más de adentro que cubre casi toda la sección (no siempre la
      sección: en Sunny es `section.pf` dentro del `.pin-spacer`). Se marcan con `data-miiles-fondo` y se pintan ellas.
      Si es degradado se guarda el original (`data-miiles-grad`) y al cambiar colores se conservan ángulo y posiciones.
    - **Texto**: el color con más letras visibles. **Acentos**: textos saturados en otro color (mínimo 4 letras, solo lo
      visible en reposo); se marcan con `data-miiles-acento` y no los toca el color de texto.
    - **Botones**: botones de 28–90 px o tarjetas-botón de hasta 140 × 600 px (contacto de Sunny), aunque estén en
      opacidad 0 por su animación de entrada. Nombre: `aria-label`, o la etiqueta de la tarjeta.
    El panel solo muestra las filas que la sección tiene (Fondo sólido/degradado, Texto, Acentos, Botones).
15. **Los objetos de la sección toman los colores de la marca** (`tintarConMarca` en `PlantillaViva.tsx`): ilustraciones,
    gráficas, íconos, etiquetas, figuras y tarjetas, no solo fondos y textos. Fotos, videos, grises, blancos y negros no
    se tocan. Los colores con saturación se agrupan por tono (el más usado primero) y cada grupo toma un color de la marca
    en orden (si ya se parece a uno, se queda con ese). Tonos medios → el color exacto; claros y oscuros conservan su luz.
    Va en estilo en línea sin `!important`, así lo que la persona elige en Colores del editor gana. Se repite a 1.2 s y
    3 s porque varias plantillas pintan sus objetos con animaciones.
16. **Sin ScrollSmoother dentro del constructor.** ScrollSmoother (GSAP) suaviza el scroll con retraso; al moverlo desde el
    lienzo se queda trabado lejos de la sección (en Bloom 25 la ventana de Marcas mostraba «Mi trabajo»). Se apaga al cargar
    (`ScrollSmoother.get().kill()` + `ScrollTrigger.refresh()`): la plantilla queda con scroll normal y sus animaciones con
    ScrollTrigger siguen funcionando. El smooth scroll lo da el lienzo.
17. **No partir escenas ni columnas** (`scripts/capturar-secciones.mjs`): un bloque alto solo se parte en sus hijos si van uno
    debajo de otro, sin encimarse y sin partes fijas (sticky). Columnas lado a lado (Eclipse 14) o una parte fija con otra
    que pasa encima (Aura 13, Blush 15) son una sola sección. El tipo se decide primero por el id (`#contacto`).
18. **Secciones interactivas** (`PlantillaViva.tsx`): carruseles, botones, gráficas y esquemas funcionan dentro del lienzo.
    Para no romper la ventana espejo: la rueda vertical se pasa al lienzo (la horizontal se queda para carruseles), los
    enlaces y formularios no navegan (las acciones propias de los botones sí corren), las teclas de scroll no mueven la
    plantilla y, si algo la mueve por dentro (un foco, un ancla), el lienzo vuelve a acomodar esa ventana.
19. **Carga optimizada** (`ConstructorDemo.tsx`): cada sección carga su plantilla cuando está a 1.5 pantallas o menos del
    lienzo visible; mientras, se ve su captura con el mismo tamaño. Una vez cargada no se descarga (no se recarga al volver).
    Al abrir Sunny cargan 4 de 9 secciones. Lienzos 3D fijos de la plantilla (como la cuadrícula de Eclipse) no se ocultan:
    dibujan el contenido de su sección.
