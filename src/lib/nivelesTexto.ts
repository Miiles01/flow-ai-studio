/*
  Niveles de texto de una sección (para elegir tipografía por nivel en Marca → Tipografía).
  Las plantillas no son parejas: unas usan <h1>/<h2>/<h3>, otras arman sus títulos con <div> o los generan con JS.
  Por eso cada texto se clasifica por su etiqueta y, si no es un encabezado, por su tamaño (medido a 1280 px de ancho):
    ≥ 56 px → h1 (títulos) · ≥ 30 px → h2 (subtítulos) · ≥ 20 px → h3 · el resto → p (descripciones).
*/
export type Nivel = "h1" | "h2" | "h3" | "p" | "boton";
/** [nivel, etiqueta corta, nombre]. Los textos cortos dentro de enlaces o botones son «boton». */
export const NIVELES: [Nivel, string, string][] = [["h1", "H1", "Títulos"], ["h2", "H2", "Subtítulos"], ["h3", "H3", "Encabezados"], ["p", "P", "Descripciones"], ["boton", "Botón", "Botones"]];
export const NIVELES_ID: Nivel[] = NIVELES.map(([n]) => n);

/** Marca cada elemento con texto propio con data-miiles-nivel. `ancho` = ancho de diseño de referencia. */
export function marcarNiveles(raiz: Element, ancho = 1280) {
  const win = raiz.ownerDocument.defaultView;
  if (!win) return;
  const real = raiz.getBoundingClientRect().width || ancho;
  const factor = ancho / real;
  raiz.querySelectorAll("*").forEach((el) => {
    if (el.closest("svg, script, style, noscript")) return;
    const propio = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 1);
    if (!propio) return;
    const tag = el.tagName.toLowerCase();
    // Botones y enlaces con texto corto (antes que los tamaños).
    // Los enlaces del menú (logo, secciones) no son botones; los botones con fondo o borde sí, aunque estén en el menú.
    const enBoton = el.closest("button, [role='button'], .btn, .button") || (!el.closest("nav") && el.closest("a"));
    if (enBoton && (el.textContent ?? "").trim().length <= 40) { el.setAttribute("data-miiles-nivel", "boton"); return; }
    let nivel: Nivel | null = tag === "h1" ? "h1" : tag === "h2" ? "h2" : tag === "h3" || tag === "h4" ? "h3" : null;
    if (!nivel) {
      const px = parseFloat(win.getComputedStyle(el).fontSize) * factor;
      nivel = px >= 56 ? "h1" : px >= 30 ? "h2" : px >= 20 ? "h3" : "p";
    }
    el.setAttribute("data-miiles-nivel", nivel);
  });
}

/** CSS que pone la fuente de cada nivel (solo los niveles que tienen fuente). */
export const cssNiveles = (fuentes: Partial<Record<Nivel, string>>, prefijo = "") =>
  Object.entries(fuentes)
    .filter(([, v]) => v)
    .map(([n, v]) => `${prefijo}[data-miiles-nivel="${n}"]{font-family:${v} !important}`)
    .join("\n");
