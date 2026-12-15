/**
 * Reglas para mostrar una sección de una plantilla original dentro del lienzo del constructor.
 * (Las mismas reglas están explicadas en src/lib/REGLAS-SECCIONES.md.)
 *
 * Cada sección es una VENTANA a la página original, no una copia:
 *  1. La plantilla se abre completa en un iframe del ancho real (1280 px o 390 px en celular) y del alto del lienzo,
 *     así las unidades vh y las animaciones con scroll se calculan igual que en la página original.
 *  2. La ventana mide lo mismo que la sección (su alto real, medido en vivo) y recorta lo demás.
 *  3. Espejo exacto: el iframe se coloca a la altura del lienzo visible y su scroll es «inicio de la sección + lo que
 *     el lienzo ya avanzó dentro de ella» (también en negativo, cuando la sección apenas va entrando por abajo).
 *     Así cada punto de la sección está donde estaría en la página original, y pines, parallax, carruseles y
 *     animaciones ven el mismo scroll que en la original.
 *  4. Siempre se puede llegar: al final del documento se agrega un espacio de una pantalla, para que las últimas
 *     secciones (contacto, pie) puedan subir hasta arriba y no se vea lo de arriba duplicado.
 *  5. El inicio se mide en vivo (las imágenes y animaciones de arriba lo mueven al cargar); si la sección está fijada
 *     por GSAP (pin) se mide su envoltorio (.pin-spacer), que no se mueve.
 *  6. (ver también la regla 9 en zonaSeccion: bloques de adentro llevan su espacio alrededor.)
 *  7. Lo que la plantilla deja fijo en pantalla y no es de la sección (menú, loaders, fotos fijas de otra sección)
 *     se oculta; lo fijo de la propia sección se vuelve parte de ella (y su efecto lo hace la transición «Se revela»).
 */

/**
 * Zona de la sección dentro del documento de la plantilla (px de la plantilla): dónde empieza y cuánto mide.
 * Regla 9: si el selector es un bloque de adentro de una sección (no la sección completa), la zona incluye el espacio
 * que lo rodea: el relleno del padre si es el primero o el último, y la mitad del hueco con su vecino si no.
 * Así no se corta el margen de arriba ni el de abajo, y dos bloques seguidos no repiten el espacio.
 */
export function zonaSeccion(win: Window, selector: string): { top: number; alto: number } | null {
  let sec = win.document.querySelector(selector);
  if (!sec) return null;
  if (sec.parentElement?.classList.contains("pin-spacer")) sec = sec.parentElement;
  const r = sec.getBoundingClientRect();
  // Regla 11: el inicio se mide por el diseño (cadena de offsetTop), no por el rectángulo en pantalla.
  // Las plantillas con GSAP ScrollSmoother mueven todo el contenido con un transform que va con retraso;
  // medido con getBoundingClientRect, el inicio cambia con cada cuadro y el scroll de la ventana nunca alcanza
  // su sección (se desfasa unos 100 px). Con offsetTop el inicio es siempre el mismo.
  let top = 0;
  for (let n: HTMLElement | null = sec as HTMLElement; n && n !== win.document.body; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
  let fin = top + r.height;
  const padre = sec.parentElement;
  const esSeccion = /^(SECTION|HEADER|FOOTER|MAIN|BODY)$/.test(sec.tagName) || !padre || /^(MAIN|BODY)$/.test(padre.tagName);
  if (!esSeccion && padre) {
    const visibles = (el: Element | null, paso: "previousElementSibling" | "nextElementSibling") => {
      let x = el?.[paso] ?? null;
      while (x && x.getBoundingClientRect().height < 1) x = x[paso];
      return x;
    };
    const pr = padre.getBoundingClientRect();
    const antes = visibles(sec, "previousElementSibling"), despues = visibles(sec, "nextElementSibling");
    const arriba = antes ? (r.top - antes.getBoundingClientRect().bottom) / 2 : r.top - pr.top;
    const abajo = despues ? (despues.getBoundingClientRect().top - r.bottom) / 2 : pr.bottom - r.bottom;
    top -= Math.max(0, Math.min(200, arriba));
    fin += Math.max(0, Math.min(200, abajo));
  }
  return { top, alto: fin - top };
}

/** Dónde empieza la sección dentro del documento de la plantilla (px de la plantilla). */
export function inicioSeccion(win: Window, selector: string): number | null {
  return zonaSeccion(win, selector)?.top ?? null;
}

/**
 * Coloca una ventana: `envoltorio` es el bloque de la sección en el lienzo y `lienzo` el contenedor con scroll.
 * `fija` = «Se revela»: el contenido se queda quieto en pantalla mientras su sección pasa.
 */
export function colocarVentana(lienzo: HTMLElement, envoltorio: HTMLElement, fija = false) {
  const marco = envoltorio.querySelector<HTMLIFrameElement>("iframe[data-sel]");
  const vidrio = marco?.closest<HTMLElement>("[data-ventana]");
  const win = marco?.contentWindow;
  if (!marco || !vidrio || !win) return;
  const escala = Number(marco.dataset.escala) || 1;
  // Cuánto ha avanzado el lienzo dentro de esta sección (px de pantalla); negativo si aún no llega.
  const d = lienzo.scrollTop - envoltorio.offsetTop;
  // Fuera de pantalla no se mueve nada (ahorra trabajo con muchas secciones).
  if (d < -lienzo.clientHeight - 50 || d > envoltorio.offsetHeight + 50) return;
  vidrio.style.transform = `translateY(${d}px)`;
  const inicio = inicioSeccion(win, marco.dataset.sel!);
  if (inicio === null) return;
  const objetivo = Math.max(0, inicio + (fija ? 0 : d / escala));
  marco.dataset.p = String(fija ? 0 : d / escala);
  if (Math.abs(win.scrollY - objetivo) > 0.5) win.scrollTo(0, objetivo);
}
