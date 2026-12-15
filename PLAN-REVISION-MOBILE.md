# Plan: revisar y asegurar la versión de celular del constructor

Para la IA que lo implemente. Lee antes `TRASPASO-CONSTRUCTOR.md` y `src/lib/REGLAS-SECCIONES.md`.
Haz este plan **después** de terminar `PLAN-EDITAR-COLORES.md` (o al menos su paso 2), porque los dos tocan el panel
Editar.

## Qué quiere Manuel

1. Que la vista de **celular** del constructor (botón de celular en el encabezado) funcione bien con todas las plantillas:
   que cada sección se vea como la versión móvil real de la página original.
2. **En celular se desactivan las transiciones** («Cómo entra esta sección»: Normal, Se encima, Desvanecer, Se revela)
   porque afectan el rendimiento en teléfonos:
   - En el editor, con la vista de celular, el bloque «Cómo entra esta sección» **no se puede usar** (oculto o
     deshabilitado, con una nota corta).
   - En el lienzo de celular, todas las secciones entran con **scroll normal**.
   - En la página publicada, las transiciones solo corren en pantallas de 768 px o más; en celular, scroll normal.

## Qué ya se sabe (medido en el código)

- **Todas las plantillas cambian a su diseño móvil en 767 px** (`@media (max-width: 767px)`) y muchas apagan sus
  animaciones pesadas en celular desde JS (`isMobile`, `matchMedia`). Por ejemplo:
  - Velvet (16): el círculo que crece solo corre en computadora.
  - Sunny (22): la foto que se revela es una foto normal en celular.
  - Stella (5), Coral (19): sus intros y pines también cambian.

  Todo esto lo decide la plantilla al **cargar**, según el ancho del iframe.
- En el constructor, `vista === "celular"` → `movil = true`: `PlantillaViva` abre la plantilla a **390 px** de ancho.
  La ventana espejo (`ventanaSeccion.ts`) funciona igual: escala 1, alto del iframe = alto del lienzo.
- Las secciones de Miiles (`Bloque`) reciben `movil` y cambian sus columnas.
- Las transiciones del lienzo viven en `transiciones()` de `ConstructorDemo.tsx`: `data-fijo` (Se encima),
  `data-fade` (Desvanecer) y `data-revela` (Se revela). El demo de la transición es `DemoTransicion`.
- **No se ha probado celular** con la ventana espejo ni con las reglas nuevas: esta revisión es la primera.

## Paso 1 · Transiciones apagadas en celular (código)

1. **Editor** (bloque «Cómo entra esta sección» del panel Editar): si `movil`, no muestres los 4 botones. En su lugar va
   una línea en gris:
   «En celular las secciones entran con scroll normal, para que tu página cargue rápido.»
   Lo que la persona eligió en computadora **no se borra**: al volver a computadora se ve igual que antes.
2. **Lienzo**: si `movil`, no pongas `data-fijo`, `data-fade` ni `data-revela` en los envoltorios. Tampoco reproduzcas
   `DemoTransicion`. Limpia los estilos que quedaron puestos (`top`, `opacity`, `transform` de «Se revela» en secciones
   sin iframe) al cambiar de computadora a celular. Que no quede nada pegado al cambiar de vista varias veces.
3. **Copiar y Publicar**: en `promptSeccion`, en `miiles.json` y en `LEEME.txt` agrega:
   «Las transiciones de entrada solo corren en pantallas de 768 px o más (`@media (min-width: 768px)` o
   `matchMedia`). En celular, scroll normal y sin efectos de entrada.»
4. Agrega en `REGLAS-SECCIONES.md` la regla «En celular no hay transiciones de entrada».

## Paso 2 · Revisión de la vista de celular, plantilla por plantilla

**Preparación**
- Servidor «constructor-rapido» (puerto 5203). Si pide sesión, pídele a Manuel que inicie sesión; tú no escribes
  contraseñas.
- Panel lateral y Editar cerrados. Toca el botón de celular. Espera a que carguen las secciones: en celular cada
  sección se mide de nuevo.

**Checklist por plantilla** (las 21: 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26):
1. Corre `scripts/chequear-ventanas.js`: `malos` debe salir vacío.
2. Recorre la página con capturas (inicio, mitad y final de cada sección, y los cortes) y compárala con la original abierta
   en una pestaña de 390 px de ancho (`resize_window` con preset `mobile` y
   `http://localhost:5203/constructor-demo/plantillas/ugc-vN/index.html`).
3. Busca:
   - texto o fotos que se salen de lado (scroll horizontal)
   - secciones demasiado altas o vacías
   - duplicados o márgenes cortados
   - loaders visibles
   - menús o botones flotantes que se cuelan
   - secciones en blanco porque la plantilla esconde algo en celular
4. **Alto de pantalla**: el lienzo de celular es más bajo que un teléfono real, así que las secciones con `100vh`
   quedan más bajas. Mide si alguna plantilla se ve mal por eso. Si pasa en varias, la solución general es darle al
   lienzo de celular una proporción de teléfono (390 × 844, escalado para que quepa) en lugar del alto del lienzo.
   Hazlo como regla en `ventanaSeccion.ts` / `PlantillaViva.tsx`, no por plantilla.
5. **Cambio de vista**: computadora → celular → computadora. Las secciones se vuelven a cargar en su diseño correcto,
   sin quedarse con las medidas de la otra vista, y las transiciones de computadora vuelven a funcionar.
6. **Editor en celular**: abre Editar en 2 secciones. «Cómo entra esta sección» no se puede usar. Los colores (del
   plan de colores) siguen funcionando y se ven en el diseño móvil. Copiar funciona.

**Orden sugerido** (de menos a más riesgo, igual que la revisión de computadora):
- 2, 3, 18, 20
- 15, 17, 16
- 7, 14, 23, 6
- 21, 25, 19
- 4, 8
- 13, 26 (React)
- 5, 9, 22 (revisadas antes en computadora, para comparar)

**Si algo falla**: busca la causa en el código original (`~/Code/miiles-briefs/public/ugc-vN`). Arréglalo como regla
general y anótalo en `REGLAS-SECCIONES.md`. Después vuelve a correr el chequeo en celular **y en computadora** en Sunny
(22) y Velvet (16), para no romper computadora.

## Paso 3 · Rendimiento en celular

- En la vista de celular hay un iframe por sección (hasta 14 en algunas plantillas). Mide el tiempo hasta que todas
  están listas y si el scroll se traba (el panel de rendimiento o `requestAnimationFrame` midiendo cuadros).
- Si se traba, la regla general es cargar el iframe de una sección solo cuando está cerca de la pantalla (por ejemplo,
  una pantalla antes) y mostrar mientras su captura (`s.img`). Aplica a computadora y celular.

## Pregunta pendiente para Manuel (hazla antes del Paso 1)

**Smooth scroll en celular:** las transiciones se apagan en celular. ¿El smooth scroll también? Lo común es usar el
scroll nativo del teléfono, porque el suave suele sentirse pesado en pantallas táctiles. Recomendación: apagarlo en
celular. Pregúntale una sola vez y aplica lo que diga en el lienzo, en el prompt y en el zip.

## Entrega

- Commit por paso, sin push ni Lovable hasta que Manuel lo diga.
- Al final dale:
  - una tabla de las 21 plantillas en celular (cómo estaba, qué arreglaste, cómo quedó)
  - las reglas nuevas
  - capturas de 3 plantillas en celular
  - lo que no pudiste verificar

  Actualiza `TRASPASO-CONSTRUCTOR.md`.
