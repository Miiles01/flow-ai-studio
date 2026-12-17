/*
  Muestra una sección REAL de una plantilla (la página de verdad, en un iframe del mismo origen) y le aplica
  los textos que el usuario edita. Solo se monta un iframe: el de la hoja seleccionada. Las miniaturas del
  índice siguen siendo capturas, así que no pesan.
  Los campos se buscan por reglas comunes (primer título, primer párrafo, primer botón…), no por plantilla.
*/
import { zonaSeccion } from "@/lib/ventanaSeccion";
import { useEffect, useRef, useState } from "react";
import { cssNiveles, marcarNiveles, type Nivel } from "@/lib/nivelesTexto";

// Colores: cada plantilla pinta con variables CSS; aquí se dice cuáles toma el color de la marca.
const aclarar = (hex: string, f: number) => {
  const c = hex.replace("#", "");
  const v = [0, 2, 4].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0"));
  return `#${v.join("")}`;
};
const hsl = (hex: string) => {
  const c = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${Math.round(((h * 60) + 360) % 360)} ${Math.round(sat * 100)}% ${Math.round(l * 100)}%`;
};
// c = principal; s = los demás colores de la marca (segundo, tercero…), que van a fondos y acentos.
const VARIABLES: Record<string, (c: string, s: string[]) => Record<string, string>> = {
  "ugc-v19": (c, s) => ({ "--coral": c, "--coral-deep": aclarar(c, 0.72), ...(s[0] ? { "--blush": s[0] } : {}), ...(s[1] ? { "--lilac": s[1] } : {}), ...(s[2] ? { "--sage": s[2] } : {}), ...(s[3] ? { "--sand": s[3] } : {}) }),
  "ugc-v21": (c, s) => ({ "--gold": c, "--gold-deep": aclarar(c, 0.8), ...(s[0] ? { "--name": s[0] } : {}), ...(s[1] ? { "--cream": s[1] } : {}) }),
  "ugc-v23": (c, s) => ({ "--lime": c, "--select": c, ...(s[0] ? { "--blue": s[0] } : {}), ...(s[1] ? { "--orange": s[1] } : {}) }),
  "ugc-v25": (c) => ({ "--h": c }),
  "ugc-v26": (c, s) => ({ "--accent": hsl(c), "--ring": hsl(c), "--miiles-blue": c, ...(s[0] ? { "--miiles-blue-light": s[0] } : {}) }),
  // Las que se partieron después: su color más fuerte toma el principal y los suaves, los secundarios.
  // Minimalist (v2), v3 y v13 son en blanco y negro: solo cambian de tipografía.
  "ugc-v4": (c) => ({ "--accent": c }),
  "ugc-v5": (c, s) => ({ "--brand": c, ...(s[0] ? { "--lilac": s[0] } : {}) }),
  "ugc-v6": (c, s) => ({ "--blue": c, ...(s[0] ? { "--sky": s[0] } : {}) }),
  "ugc-v7": (c, s) => ({ "--orange": c, ...(s[0] ? { "--blue": s[0] } : {}), ...(s[1] ? { "--hot": s[1] } : {}) }),
  "ugc-v8": (c, s) => ({ "--green": c, "--green-deep": aclarar(c, 0.67), ...(s[0] ? { "--lime": s[0] } : {}) }),
  "ugc-v9": (c, s) => ({ "--orange": c, ...(s[0] ? { "--pink": s[0] } : {}) }),
  "ugc-v14": (c) => ({ "--menu-blue": c }),
  "ugc-v15": (c) => ({ "--light": c }),
  "ugc-v16": (c) => ({ "--brand": c, "--pink": c, "--pink-press": aclarar(c, 0.85) }),
  "ugc-v17": (c, s) => ({ "--lime": c, ...(s[0] ? { "--pink": s[0] } : {}), ...(s[1] ? { "--sky": s[1] } : {}) }),
  "ugc-v18": (c, s) => ({ "--yellow": c, ...(s[0] ? { "--orange": s[0] } : {}) }),
  "ugc-v20": (c) => ({ "--lav": c }),
  "ugc-v22": (c, s) => ({ "--yellow": c, ...(s[0] ? { "--olive": s[0] } : {}) }),
};
/**
 * Colores propios de una sección (vacío = como venga de la plantilla).
 * fondo = sólido; degradado = colores del degradado en orden (si viene, manda sobre fondo); texto = color del texto;
 * acento = color de los textos de acento (palabras resaltadas); botones / boton[i] = todos o uno.
 */
export type ColoresHoja = { fondo?: string; degradado?: string[]; posiciones?: number[]; texto?: string; acento?: string; botones?: string; boton?: Record<number, string> };
// Regla 13: los colores de una sección se aplican con su selector como alcance y las variables se declaran en ella.
export type BotonSeccion = { i: number; nombre: string };
/** ¿La plantilla tiene acentos con color de marca? (Minimalist 2, 3 y 13 son en blanco y negro: no.) */
export const tieneAcento = (carpeta: string) => !!VARIABLES[carpeta];
const lum = (hex: string) => {
  const c = hex.replace("#", "");
  const v = (c.length === 3 ? c.split("").map((x) => x + x).join("") : c).slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Color de texto legible sobre un botón de ese color. */
export const contraste = (hex: string) => (lum(hex) > 0.4 ? "#111111" : "#ffffff");

// Botones reales de una sección: enlaces cortos con caja (no tarjetas, no redes, no el menú).
export const SEL_BOTON = "button, [role=button], .btn, .button, a";
// Botón normal (28–90 px) o tarjeta-botón de contacto (hasta 140 px de alto y 600 de ancho, como las de Sunny).
const comoBoton = (info: { texto: string; alto: number; ancho: number; caja: boolean }) =>
  info.caja && info.texto.length >= 1 && info.texto.length <= 60 && info.alto >= 28 && (info.alto <= 90 || (info.alto <= 140 && info.ancho <= 600));
const textoBoton = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ").trim();
/** Nombre legible del botón: aria-label, el primer hijo o la mitad si el texto está repetido por la animación. */
export function nombreBoton(el: Element): string {
  const aria = el.getAttribute("aria-label")?.trim();
  if (aria) return aria;
  const txt = textoBoton(el);
  const hijo = el.firstElementChild ? textoBoton(el.firstElementChild) : "";
  // Tarjeta-botón con etiqueta y dato (WhatsApp / +52 55…): el nombre es la etiqueta.
  if (hijo && el.children.length >= 2 && hijo.length < txt.length && !txt.startsWith(hijo.repeat(2))) return hijo.slice(0, 60);
  const mitad = txt.length >= 2 && txt.length % 2 === 0 && txt.slice(0, txt.length / 2) === txt.slice(txt.length / 2) ? txt.slice(0, txt.length / 2) : "";
  const repetido = hijo && hijo.length < txt.length && txt === hijo.repeat(Math.max(1, Math.round(txt.length / hijo.length)));
  return (mitad || (repetido ? hijo : "") || txt).slice(0, 60);
}
/** Marca los botones reales de la sección con data-miiles-boton="0..n" y devuelve su lista para el panel. */
export function botonesDe(doc: Document, selector: string): BotonSeccion[] {
  const sec = doc.querySelector(selector);
  if (!sec) return [];
  const win = doc.defaultView;
  if (!win) return [];
  sec.querySelectorAll("[data-miiles-boton]").forEach((x) => x.removeAttribute("data-miiles-boton"));
  const out: BotonSeccion[] = [];
  sec.querySelectorAll(SEL_BOTON).forEach((el) => {
    if (el.closest("nav, .nav")) return;
    if (el.parentElement?.closest(SEL_BOTON)) return; // dentro de otro botón: no es un botón propio
    if (el.querySelector("img, video")) return;
    const cs = win.getComputedStyle(el);
    // La opacidad no cuenta: muchos botones entran con una animación y al cargar están en 0.
    if (cs.display === "none" || cs.visibility === "hidden") return;
    const r = el.getBoundingClientRect();
    if (r.width < 1) return;
    const bg = cs.backgroundColor && !/^rgba?\(0, 0, 0, 0\)$/.test(cs.backgroundColor) && cs.backgroundColor !== "transparent";
    const borde = ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(cs[`border${k}Width` as "borderTopWidth"]) > 0);
    if (!comoBoton({ texto: textoBoton(el), alto: r.height, ancho: r.width, caja: !!bg || borde })) return;
    const i = out.length;
    el.setAttribute("data-miiles-boton", String(i));
    out.push({ i, nombre: nombreBoton(el) });
  });
  return out;
}
/** Lo que la sección tiene de verdad, para armar el panel de colores: fondo (sólido o degradado), texto, acento y botones. */
export type AnalisisSeccion = { fondo: { tipo: "solido" | "degradado"; colores: string[]; posiciones?: number[] }; texto: string | null; acento: string | null; botones: BotonSeccion[] };
const transparente = (c: string) => !c || c === "transparent" || /^rgba\([^)]*[,/]\s*0\)$/.test(c);
/** rgb()/rgba()/#hex → #RRGGBB (null si es transparente). */
export const aHex = (c: string): string | null => {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.toUpperCase();
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, al] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (al === 0) return null;
  return "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase();
};
const COLOR_CSS = /rgba?\([^)]+\)|#[0-9a-f]{3,8}\b/gi;
const rgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16));
const saturacion = (hex: string) => { const [r, g, b] = rgb(hex).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
const distancia = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** Cambia los colores de un degradado CSS por los nuevos, en orden, conservando ángulo y posiciones. */
export const recolorearDegradado = (grad: string, nuevos: string[]) => { let k = 0; return grad.replace(COLOR_CSS, (m) => nuevos[k++] ?? m); };
/** Colores y posiciones (%) de un degradado CSS; si una parada no trae posición, se reparten parejo. */
export const paradasDe = (grad: string) => {
  const out: { color: string; pos?: number }[] = [];
  for (const m of grad.matchAll(/(rgba?\([^)]+\)|#[0-9a-f]{3,8}\b)\s*(-?[\d.]+%)?/gi)) { const c = aHex(m[1]); if (c) out.push({ color: c, pos: m[2] ? parseFloat(m[2]) : undefined }); }
  return out.map((x, i) => ({ color: x.color, pos: x.pos ?? (out.length > 1 ? (i / (out.length - 1)) * 100 : 0) }));
};
/**
 * Arma el degradado elegido. Si solo cambiaron colores (misma cantidad, sin posiciones), se recolorea el original;
 * si se movieron, agregaron o quitaron paradas, se arma de nuevo con el ángulo (o forma) del original.
 */
export const armarDegradado = (cols: string[], pos?: number[], original?: string | null) => {
  if (original && !pos && (original.match(COLOR_CSS) ?? []).length === cols.length) return recolorearDegradado(original, cols);
  const ang = original?.match(/^(?:repeating-)?linear-gradient\(\s*((?:-?[\d.]+(?:deg|turn|rad|grad))|to [a-z ]+)\s*,/i)?.[1] ?? "180deg";
  const forma = original && /radial-gradient/.test(original) ? "radial-gradient(circle" : `linear-gradient(${ang}`;
  return `${forma}, ${cols.map((c, i) => `${c}${pos?.[i] !== undefined ? ` ${Math.round(pos[i])}%` : ""}`).join(", ")})`;
};

/**
 * Regla 14: analiza la sección como se ve. Marca en el iframe:
 *  - data-miiles-fondo="i": las capas que pintan el fondo visible (la sección o capas de adentro que la cubren casi
 *    entera; si ninguna pinta, la sección misma) y data-miiles-grad con su degradado original.
 *  - data-miiles-acento: textos en un color de acento (saturado y distinto del texto principal).
 *  - data-miiles-boton (botonesDe).
 */
export function analizarSeccion(doc: Document, selector: string): AnalisisSeccion | null {
  const sec = doc.querySelector(selector);
  const win = doc.defaultView;
  if (!sec || !win) return null;
  [sec, ...Array.from(sec.querySelectorAll("[data-miiles-fondo],[data-miiles-acento]"))].forEach((x) => {
    x.removeAttribute("data-miiles-fondo"); x.removeAttribute("data-miiles-grad"); x.removeAttribute("data-miiles-acento");
  });
  const botones = botonesDe(doc, selector);
  const sr = sec.getBoundingClientRect();
  const pinta = (el: Element) => { const cs = win.getComputedStyle(el); return /gradient/.test(cs.backgroundImage) || !transparente(cs.backgroundColor); };
  const altoMin = Math.min(sr.height * 0.6, win.innerHeight * 0.8);
  const capas = [sec, ...Array.from(sec.querySelectorAll("*"))].filter((el) => {
    if (el !== sec && el.closest("button, a, img, picture, video, svg, [data-miiles-boton]")) return false;
    const r = el.getBoundingClientRect();
    return r.width >= sr.width * 0.9 && r.height >= altoMin && pinta(el);
  });
  // El fondo que se ve es el de la capa más de adentro; si la sección no pinta, el que hereda de afuera.
  let origen: Element | null = capas[capas.length - 1] ?? null;
  if (!origen) { let x = sec.parentElement; while (x && !pinta(x)) x = x.parentElement; origen = x ?? doc.body; }
  let fondo: AnalisisSeccion["fondo"] = { tipo: "solido", colores: ["#FFFFFF"] };
  const cso = win.getComputedStyle(origen);
  if (/gradient/.test(cso.backgroundImage)) {
    const ps = paradasDe(cso.backgroundImage).slice(0, 6);
    if (ps.length >= 2) fondo = { tipo: "degradado", colores: ps.map((x) => x.color), posiciones: ps.map((x) => x.pos) };
  } else { const h = aHex(cso.backgroundColor); if (h) fondo = { tipo: "solido", colores: [h] }; }
  (capas.length ? capas : [sec]).forEach((el, i) => {
    el.setAttribute("data-miiles-fondo", String(i));
    const img = win.getComputedStyle(el).backgroundImage;
    if (/gradient/.test(img)) el.setAttribute("data-miiles-grad", img);
  });
  // Texto: el color con más letras; acentos: textos saturados en otro color (como «se queda» en amarillo).
  const items: { el: Element; hex: string; n: number }[] = [];
  const pesos = new Map<string, number>();
  sec.querySelectorAll("*").forEach((el) => {
    if (el.closest("[data-miiles-boton], nav, .nav, svg, script, style, noscript")) return;
    const propio = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("").trim();
    if (!propio) return;
    const cs = win.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || el.getBoundingClientRect().width < 1) return;
    // Solo lo que se ve en reposo (no los detalles que aparecen con una animación).
    let op = 1;
    for (let x: Element | null = el; x && x !== sec.parentElement; x = x.parentElement) op *= Number(win.getComputedStyle(x).opacity);
    if (op < 0.1) return;
    const hex = aHex(cs.color);
    if (!hex) return;
    items.push({ el, hex, n: propio.length });
    pesos.set(hex, (pesos.get(hex) ?? 0) + propio.length);
  });
  const texto = [...pesos].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
  const acentos = texto ? items.filter((x) => x.hex !== texto && saturacion(x.hex) > 0.3 && distancia(x.hex, texto) > 60) : [];
  const pa = new Map<string, number>();
  acentos.forEach((x) => { x.el.setAttribute("data-miiles-acento", ""); pa.set(x.hex, (pa.get(x.hex) ?? 0) + x.n); });
  // Un acento cuenta si suma al menos 4 letras (un número suelto de una tarjeta no es un acento de la sección).
  const mejor = [...pa].sort((x, y) => y[1] - x[1])[0];
  const acento = mejor && mejor[1] >= 4 ? mejor[0] : null;
  if (!acento) acentos.forEach((x) => x.el.removeAttribute("data-miiles-acento"));
  return { fondo, texto, acento, botones };
}

/** #RRGGBB → [tono 0–360, saturación 0–1, luz 0–1]. */
const hslDe = (hex: string): [number, number, number] => {
  const [r, g, b] = rgb(hex).map((x) => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
};
const hexDeHsl = (h: number, s: number, l: number) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
};
const difTono = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const PROPS_TINTA: [keyof CSSStyleDeclaration, string][] = [["backgroundColor", "background-color"], ["color", "color"], ["fill", "fill"], ["stroke", "stroke"], ["borderTopColor", "border-color"]];

/**
 * Regla 15: los objetos de la sección (ilustraciones, gráficas, íconos, etiquetas, figuras, tarjetas) toman los colores
 * de la marca, no solo fondos y textos. Fotos y videos no se tocan; tampoco grises, blancos ni negros.
 * Los colores con saturación se agrupan por tono (los más usados primero) y cada grupo toma un color de la marca
 * (si ya se parece a uno, se queda con ese). Los tonos medios toman el color exacto; los claros y oscuros conservan su luz
 * (una lila clara pasa a un tono claro de la marca). Va en estilo en línea sin !important: lo que la persona cambia a
 * mano en la sección (Colores del editor, con !important) gana.
 */
export function tintarConMarca(doc: Document, selector: string, marca: string[]) {
  const sec = doc.querySelector(selector);
  const win = doc.defaultView;
  if (!sec || !win) return;
  const els = [sec, ...Array.from(sec.querySelectorAll("*"))].filter((el) => !el.closest("img, video, picture, canvas, iframe")) as (HTMLElement | SVGElement)[];
  // Se deshace lo teñido antes (por si cambió la marca) y se lee lo original.
  els.forEach((el) => {
    const previo = el.getAttribute("data-miiles-tinta");
    if (!previo) return;
    for (const [css, v] of Object.entries(JSON.parse(previo) as Record<string, string>)) el.style.setProperty(css, v);
    el.removeAttribute("data-miiles-tinta");
  });
  const pal = marca.map((x) => aHex(x)).filter(Boolean) as string[];
  if (!pal.length) return;
  type Uso = { el: HTMLElement | SVGElement; css: string; alfa: number; h: number; s: number; l: number; peso: number };
  const usos: Uso[] = [];
  els.forEach((el) => {
    const cs = win.getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const texto = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("").trim().length;
    for (const [prop, css] of PROPS_TINTA) {
      const v = String(cs[prop] ?? "");
      if (css === "border-color" && !(parseFloat(cs.borderTopWidth) > 0)) continue;
      if (css === "color" && !texto && !(el instanceof SVGElement)) continue;
      if ((css === "fill" || css === "stroke") && !(el instanceof SVGElement)) continue;
      const hex = aHex(v);
      if (!hex) continue;
      const [h, sa, l] = hslDe(hex);
      if (sa < 0.25 || l < 0.12 || l > 0.93) continue;
      const alfa = Number(v.match(/rgba\([^)]*,\s*([\d.]+)\)/)?.[1] ?? 1);
      usos.push({ el, css, alfa, h, s: sa, l, peso: css === "color" ? texto : Math.max(1, (r.width * r.height) / 1000) });
    }
  });
  if (!usos.length) return;
  // Grupos por tono, del más usado al menos usado.
  const grupos: { h: number; peso: number; usos: Uso[] }[] = [];
  usos.forEach((u) => { const g = grupos.find((x) => difTono(x.h, u.h) < 22); if (g) { g.peso += u.peso; g.usos.push(u); } else grupos.push({ h: u.h, peso: u.peso, usos: [u] }); });
  grupos.sort((a, b) => b.peso - a.peso);
  const marcaHsl = pal.map(hslDe);
  let siguiente = 0;
  grupos.forEach((g) => {
    const igual = marcaHsl.findIndex((m) => m[1] > 0.2 && difTono(m[0], g.h) < 15);
    const k = igual >= 0 ? igual : siguiente++ % pal.length;
    const [mh, ms] = marcaHsl[k];
    g.usos.forEach((u) => {
      const base = u.l >= 0.3 && u.l <= 0.72 ? pal[k] : hexDeHsl(mh, Math.max(ms, 0.35), u.l);
      const [r, gg, b] = rgb(base);
      const nuevo = u.alfa < 1 ? `rgba(${r}, ${gg}, ${b}, ${u.alfa})` : base;
      const previo = JSON.parse(u.el.getAttribute("data-miiles-tinta") ?? "{}") as Record<string, string>;
      if (!(u.css in previo)) previo[u.css] = u.el.style.getPropertyValue(u.css);
      u.el.setAttribute("data-miiles-tinta", JSON.stringify(previo));
      u.el.style.setProperty(u.css, nuevo);
    });
  });
}

/** El fondo elegido como valor CSS (sólido o degradado genérico de arriba hacia abajo). */
export const fondoCss = (c: ColoresHoja | undefined) => {
  const g = c?.degradado?.filter(Boolean) ?? [];
  return g.length >= 2 ? armarDegradado(g, c?.posiciones) : c?.fondo;
};

/**
 * CSS de los colores propios de una sección. Todo va con el selector de la sección como alcance, así no toca a las demás.
 * `zona`: cuánto sobresale la ventana por arriba y por abajo de un bloque de adentro; el fondo pinta también ese espacio.
 * `capas`: las capas de fondo marcadas por analizarSeccion (con su degradado original, para conservar ángulo y posiciones).
 * Sin capas (código copiado) se pinta la sección misma.
 */
export function cssColores(carpeta: string, selector: string, c: ColoresHoja | undefined, zona?: { arriba: number; abajo: number } | null, conMarca = true, capas?: { i: string; grad: string | null }[]): string {
  if (!c) return "";
  let css = "";
  const grad = c.degradado?.filter(Boolean) ?? [];
  const general = fondoCss(c);
  if (general) {
    if (capas?.length) {
      for (const k of capas) {
        const v = grad.length >= 2 && k.grad ? armarDegradado(grad, c.posiciones, k.grad) : general;
        css += `${selector}[data-miiles-fondo="${k.i}"],${selector} [data-miiles-fondo="${k.i}"]{background:${v}!important}\n`;
      }
    } else css += `${selector}{background:${general}!important}\n`;
    if (zona && (zona.arriba > 0.5 || zona.abajo > 0.5)) {
      css += `${selector}{position:relative;isolation:isolate}\n${selector}::before{content:"";position:absolute;left:0;right:0;top:-${Math.round(zona.arriba)}px;bottom:-${Math.round(zona.abajo)}px;background:${general};z-index:-1;pointer-events:none}\n`;
    }
  }
  if (c.texto) {
    const no = ":not([data-miiles-boton]):not([data-miiles-boton] *):not([data-miiles-acento]):not([data-miiles-acento] *)";
    css += `${selector}{color:${c.texto}!important}\n${selector} :is(h1,h2,h3,h4,h5,h6,p,li,span,em,strong,b,i,small,blockquote,figcaption,dt,dd,label,div,time,cite)${no}{color:${c.texto}!important}\n`;
  }
  if (c.acento) {
    css += `${selector} [data-miiles-acento]{color:${c.acento}!important}\n`;
    if (conMarca) { const v = Object.entries(VARIABLES[carpeta]?.(c.acento, []) ?? {}); if (v.length) css += `${selector}{${v.map(([k, x]) => `${k}:${x}`).join(";")}}\n`; }
  }
  const boton = (col: string, extra = "") =>
    `${selector} [data-miiles-boton${extra}]{background:${col}!important;border-color:${col}!important;color:${contraste(col)}!important}\n${selector} [data-miiles-boton${extra}] *{color:inherit!important}\n`;
  if (c.botones) css += boton(c.botones);
  for (const [i, col] of Object.entries(c.boton ?? {})) if (col) css += boton(col, `="${i}"`);
  return css;
}

// Marcas EDITAR en el código que se copia: dicen a la IA qué parte hay que preguntar a la persona.
const CONT_MARCA = '[id*="marca" i],[class*="marca" i],[id*="logo" i],[class*="logo" i],[id*="client" i],[class*="client" i],[id*="brand" i],[class*="brand" i],[id*="colabor" i],[class*="colabor" i]';
const palabrasDe = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
export function ponerComentariosEditar(raiz: Element, nombresBotones: Record<string, string> = {}) {
  const doc = raiz.ownerDocument;
  const lista: Element[] = [...raiz.querySelectorAll("h1,h2,h3,p,img,picture,video,svg[aria-label],button,a,[role=button],.btn,.button")];
  if (/^(H1|H2|H3|P|IMG|PICTURE|VIDEO)$/.test(raiz.tagName)) lista.unshift(raiz);
  const comentar = (el: Element, texto: string) => {
    let p = el.previousSibling;
    while (p && p.nodeType === 8) { if ((p as Comment).data.trim() === texto) return; p = p.previousSibling; }
    // Repetidos seguidos (una cuadrícula de 12 logos) llevan un solo comentario, antes del primero.
    const pe = el.previousElementSibling;
    if (pe && pe.previousSibling && pe.previousSibling.nodeType === 8 && (pe.previousSibling as Comment).data.trim() === texto) return;
    el.parentNode?.insertBefore(doc.createComment(" " + texto + " "), el);
  };
  for (const el of lista) {
    const tag = el.tagName.toLowerCase();
    if (el.closest("svg") && tag !== "svg") continue; // nada de comentarios dentro de un svg
    if (el.hasAttribute("data-miiles-boton")) {
      const i = el.getAttribute("data-miiles-boton") ?? "0";
      const n = nombresBotones[i] ?? (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
      comentar(el, `EDITAR: botón «${n}». Pregunta a dónde lleva (WhatsApp, correo, enlace).`);
    } else if (/^h[1-3]$/.test(tag)) comentar(el, "EDITAR: título. Pregunta qué quiere decir aquí.");
    else if (tag === "p") { if (palabrasDe(el.textContent ?? "") > 3) comentar(el, "EDITAR: texto."); }
    else if (tag === "picture" || tag === "video") comentar(el, "EDITAR: foto o video de la persona; no uses este.");
    else if (tag === "img") {
      if (el.closest("picture")) continue;
      comentar(el, el.closest(CONT_MARCA) ? "EDITAR: logo de una marca con la que trabajó." : "EDITAR: foto o video de la persona; no uses este.");
    } else if (tag === "svg" && el.hasAttribute("aria-label")) comentar(el, "EDITAR: logo de una marca con la que trabajó.");
  }
}

// Variables de tipografía de cada plantilla; además se fuerza en todo el texto.
const VARS_FUENTE = ["--sans", "--serif", "--display"];

export type CamposHoja = { t: string; x: string; campos?: Record<string, string> };

// Dónde buscar cada campo dentro de la sección (primer selector que exista).
const REGLAS: Record<string, string> = {
  titulo: "h1, h2",
  texto: "p.hero__sub, p.hero__intro, p.about__p, p.cta__text, p.contact__text, p.s-text, p.precios__nota, p",
  boton: "a.btn, .btn, a.cta, button.cta",
  cifras: ".stat b, .num b, .numbers b, .numero__valor",
  proyectos: ".reel__cap b, .reel figcaption b, figcaption.frame__name b, .pieza__info, .work h3, h3",
  especialidades: ".card__name, .pastilla, button.layer b, h3",
  testimonio: ".quote p, .testimonio__texto, .comment p, blockquote p, blockquote",
  autor: ".quote small, .testimonio__autor strong, .comment__head b, cite",
  paquetes: "span[class*='text-[44px]']",
  preguntas: "button[aria-controls^='faq-panel']",
  contacto: "a.contact__mail, a[href^='mailto:'], .cards button.card b, [data-copiar] .canal__dato",
};
const LISTAS = new Set(["cifras", "proyectos", "especialidades"]);

/** Cambia el texto de un título conservando su acento (<em>): la última palabra queda en el <em>. */
export function ponerTitulo(el: Element, valor: string) {
  const em = el.querySelector("em");
  if (!em) { el.textContent = valor; return; }
  const palabras = valor.trim().split(/\s+/);
  const ultima = palabras.length > 1 ? palabras.pop()! : "";
  em.textContent = ultima || valor;
  const texto = palabras.length > 0 && ultima ? palabras.join(" ") + " " : "";
  Array.from(el.childNodes).forEach((n) => { if (n !== em) n.remove(); });
  el.insertBefore(document.createTextNode(texto), em);
}

/** Si la sección no usa h1/h2, el título es el texto de letra más grande. */
function textoMasGrande(sec: Element): Element | null {
  const win = sec.ownerDocument.defaultView!;
  let mejor: Element | null = null, tam = 0;
  sec.querySelectorAll("*").forEach((el) => {
    if (el.closest("nav, button, a, small, label, svg, script, style")) return;
    const propio = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 2);
    if (!propio) return;
    const px = parseFloat(win.getComputedStyle(el).fontSize);
    if (px > tam) { tam = px; mejor = el; }
  });
  return mejor;
}

/** Campos que esta sección sí puede editar (los que encuentran un elemento donde escribir). */
export function camposDisponibles(sec: Element, omitir: string[], tituloSel?: string): string[] {
  const ids = ["titulo", ...Object.keys(REGLAS).filter((k) => k !== "titulo")];
  return ids.filter((id) => {
    if (omitir.includes(id)) return false;
    if (id === "titulo") return !!((tituloSel && sec.querySelector(tituloSel)) || sec.querySelector(REGLAS.titulo) || textoMasGrande(sec));
    return !!sec.querySelector(REGLAS[id]);
  });
}

/** Precios de Peek: una línea por paquete, «Nombre · $precio». */
function ponerPaquetes(sec: Element, valor: string) {
  const nombres = Array.from(sec.querySelectorAll("div.line")).slice(1);
  const precios = Array.from(sec.querySelectorAll(REGLAS.paquetes));
  valor.split("\n").forEach((linea, i) => {
    if (!linea.trim()) return;
    const [nombre, precio] = linea.split(/[·|]/).map((x) => x.trim());
    if (nombre && nombres[i]) nombres[i].textContent = nombre;
    // «desde» ya viene como etiqueta aparte en el paquete que lo usa: no se repite dentro del precio
    if (precio && precios[i]) precios[i].textContent = precio.replace(/^desde\s+/i, "");
  });
}

/** Preguntas de Peek: una línea por pregunta, «Pregunta | respuesta». */
function ponerPreguntas(sec: Element, valor: string) {
  const botones = Array.from(sec.querySelectorAll(REGLAS.preguntas));
  valor.split("\n").forEach((linea, i) => {
    const boton = botones[i];
    if (!linea.trim() || !boton) return;
    const [pregunta, respuesta] = linea.split("|").map((x) => x.trim());
    const texto = Array.from(boton.childNodes).find((n) => n.nodeType === 3);
    if (pregunta && texto) texto.textContent = pregunta;
    const panel = sec.ownerDocument.getElementById(boton.getAttribute("aria-controls") ?? "");
    const ps = Array.from(panel?.querySelectorAll("p") ?? []);
    if (respuesta && ps[0]) { ps[0].textContent = respuesta; ps.slice(1).forEach((x) => x.remove()); }
  });
}

export function aplicar(sec: Element, id: string, valor: string) {
  if (!REGLAS[id]) return;
  if (id === "paquetes") return ponerPaquetes(sec, valor);
  if (id === "preguntas") return ponerPreguntas(sec, valor);
  let els = Array.from(sec.querySelectorAll(REGLAS[id]));
  if (id === "titulo" && !els.length) { const g = textoMasGrande(sec); if (g) els = [g]; }
  if (!els.length) return;
  if (LISTAS.has(id)) {
    valor.split("\n").forEach((linea, i) => { if (linea.trim() && els[i]) els[i].textContent = linea.trim(); });
    return;
  }
  const el = els[0];
  if (id === "titulo") ponerTitulo(el, valor);
  else el.textContent = valor;
}

export default function PlantillaViva({ carpeta, selector, alto, inicial, hoja, omitir = [], color, secundarios = [], fuente, fuenteGoogle, fuentes, googles = [], tituloSel, onDisponibles, colores, onBotones, onAnalisis, onRueda, onMovidaPropia, movil = false, ventana }: {
  carpeta: string; selector: string; alto: number; inicial: { titulo: string; texto: string }; hoja: CamposHoja; omitir?: string[]; color?: string;
  /** Los demás colores de la marca, en orden. */ secundarios?: string[];
  /** Familia CSS elegida («» = la de la plantilla) y, si es de Google, su nombre para cargarla dentro del iframe. */ fuente?: string; fuenteGoogle?: string;
  /** Tipografía por nivel (títulos H1, subtítulos H2, H3, descripciones) y las de Google que hay que cargar. */ fuentes?: Partial<Record<Nivel, string>>; googles?: string[];
  tituloSel?: string; onDisponibles?: (ids: string[]) => void;
  /** Colores propios de esta sección: fondo, acentos y botones (vacío = como venga de la plantilla). */
  colores?: ColoresHoja;
  /** Lista de botones reales de la sección, para el panel Editar. */
  onBotones?: (b: BotonSeccion[]) => void;
  /** Rueda vertical dentro de la sección: se pasa al lienzo (la horizontal se queda para los carruseles). */
  onRueda?: (dy: number) => void;
  /** La plantilla movió su propio scroll (foco, ancla…): el lienzo vuelve a acomodar la ventana. */
  onMovidaPropia?: () => void;
  /** Lo que la sección tiene (fondo, texto, acento, botones), para armar el panel de colores. */
  onAnalisis?: (a: AnalisisSeccion) => void;
  /** Celular: la plantilla se abre a 390 px y se ve su diseño responsivo de verdad. */ movil?: boolean;
  /**
   * Alto (px de pantalla) del lienzo que hace scroll. Si viene, la sección es una ventana a la página original:
   * mide su alto real y el lienzo mueve el scroll de adentro (data-top) para que pines, parallax y animaciones
   * con scroll se vean como en la plantilla.
   */ ventana?: number;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLIFrameElement>(null);
  const [escala, setEscala] = useState(0.7);
  const [listo, setListo] = useState(false);
  const onRuedaRef = useRef(onRueda); onRuedaRef.current = onRueda;
  const onMovidaRef = useRef(onMovidaPropia); onMovidaRef.current = onMovidaPropia;
  const ANCHO = movil ? 390 : 1280;
  // Alto real de la sección a ese ancho (en celular cambia); arranca con el de la captura o el de un teléfono.
  const [altoVivo, setAltoVivo] = useState(movil ? 844 : alto);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setEscala(el.clientWidth / ANCHO));
    ro.observe(el);
    setEscala(el.clientWidth / ANCHO);
    return () => ro.disconnect();
  }, [ANCHO]);
  // Al cambiar entre computadora y celular la sección se vuelve a cargar y medir.
  useEffect(() => { setListo(false); setAltoVivo(movil ? 844 : alto); }, [movil, alto]);

  const alCargar = () => {
    const win = marco.current?.contentWindow;
    const doc = marco.current?.contentDocument;
    if (!win || !doc) return;
    const css = doc.createElement("style");
    css.textContent = "nav, .nav, .menu-btn, #panel, .top, .topbar, .cookie, .cursor, .custom-cursor, .loader, .preloader, .star-intro, .has-intro .intro{display:none!important} html{scroll-behavior:auto!important;scrollbar-width:none} ::-webkit-scrollbar{display:none} body{overflow-x:clip}";
    doc.head.appendChild(css);
    // Regla 18: la sección es interactiva (carruseles, botones, gráficas, esquemas) sin romper la ventana espejo:
    // la rueda vertical se pasa al lienzo (la horizontal se queda para carruseles), los enlaces y formularios no navegan
    // (las acciones propias de los botones sí corren), las teclas de scroll no mueven la plantilla y, si algo la mueve
    // por dentro, el lienzo la vuelve a acomodar.
    if (ventana && !doc.documentElement.hasAttribute("data-miiles-interactiva")) {
      doc.documentElement.setAttribute("data-miiles-interactiva", "");
      doc.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        e.preventDefault(); e.stopPropagation();
        onRuedaRef.current?.(e.deltaY);
      }, { passive: false, capture: true });
      doc.addEventListener("click", (e) => { if ((e.target as Element | null)?.closest?.("a[href]")) e.preventDefault(); }, true);
      doc.addEventListener("submit", (e) => e.preventDefault(), true);
      doc.addEventListener("keydown", (e) => {
        if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
        if ([" ", "PageDown", "PageUp", "Home", "End", "ArrowDown", "ArrowUp"].includes(e.key)) e.preventDefault();
      }, true);
      let cuadro = 0;
      win.addEventListener("scroll", () => { cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(() => onMovidaRef.current?.()); }, { passive: true });
    }
    // Regla 4: una pantalla de espacio al final, para que las últimas secciones puedan subir hasta arriba.
    if (ventana && !doc.getElementById("miiles-espacio")) {
      const esp = doc.createElement("div");
      esp.id = "miiles-espacio";
      esp.style.cssText = "height:100vh;pointer-events:none";
      doc.body.appendChild(esp);
    }
    // Sin loaders por ahora: algunas plantillas esconden el hero hasta que su intro termina; se quita esa marca.
    // Regla 16: ScrollSmoother (GSAP) suaviza el scroll con retraso y, al moverlo desde el lienzo, se queda trabado lejos
    // de la sección (Bloom 25 mostraba «Mi trabajo» en la ventana de Marcas). El lienzo ya tiene su smooth scroll:
    // dentro del constructor se apaga y la plantilla queda con scroll normal (sus ScrollTrigger siguen funcionando).
    const sinSmoother = () => {
      const w = win as unknown as { ScrollSmoother?: { get?: () => { kill: () => void } | undefined }; ScrollTrigger?: { refresh: () => void } };
      const sm = w.ScrollSmoother?.get?.();
      if (sm) { sm.kill(); w.ScrollTrigger?.refresh(); }
    };
    sinSmoother();
    [300, 1000, 2500].forEach((ms) => setTimeout(sinSmoother, ms));
    const sinIntro = () => doc.documentElement.classList.remove("has-intro");
    sinIntro();
    [300, 1000].forEach((ms) => setTimeout(sinIntro, ms));
    // Algunas plantillas (como Peek, hecha en React) pintan su contenido después de cargar: se espera a que exista la sección.
    let intentos = 0;
    const colocar = () => {
      const sec = doc.querySelector(selector);
      if (!sec) { if (++intentos < 40) setTimeout(colocar, 250); return; }
      const colocarScroll = () => {
        // Con ventana, el lienzo dice cuánto se ha recorrido de la sección (data-p, en px de la plantilla; puede ser negativo).
        const inicio = ventana ? (zonaSeccion(win, selector)?.top ?? 0) : sec.getBoundingClientRect().top + win.scrollY;
        win.scrollTo(0, Math.max(0, inicio + (ventana ? Number(marco.current?.dataset.p ?? 0) : 0)));
        win.dispatchEvent(new Event("scroll"));
      };
      const medir = () => {
        // Con ventana se mide la zona completa (incluye el espacio alrededor de los bloques de adentro).
        const z = ventana ? zonaSeccion(win, selector) : null;
        const r = (sec as HTMLElement).getBoundingClientRect();
        if (marco.current) marco.current.dataset.top = String(Math.round(z ? z.top : r.top + win.scrollY));
        const h = Math.round(z ? z.alto : r.height); if (h > 40) setAltoVivo(h);
      };
      // Lo que la plantilla deja fijo en pantalla (fotos que se revelan, fondos): fuera de la sección se esconde para que no
      // se cuele encima; dentro, se vuelve parte de la sección. El efecto «se revela» lo hace el lienzo con la transición.
      const sinFijos = () => doc.querySelectorAll<HTMLElement>("body *").forEach((el) => {
        if (win.getComputedStyle(el).position !== "fixed" || el.parentElement?.classList.contains("pin-spacer")) return;
        // Si lo fijo ES la sección (o la envuelve), se deja fijo: siempre se ve completa dentro de su ventana y la ventana
        // la trae desde abajo (pie revelado de Studio, regla 12). Convertirlo en absoluto lo mandaba al inicio del
        // documento y al entrar se veía una franja en vez del pie.
        if (el === sec || el.contains(sec)) return;
        if (sec.contains(el)) { el.style.position = "absolute"; el.style.inset = "0"; el.style.height = "100%"; }
        else el.style.display = "none";
      });
      sinFijos();
      setTimeout(sinFijos, 1200);
      colocarScroll();
      if (movil || ventana) medir();
      setListo(true);
      [400, 1200, 2400].forEach((ms) => setTimeout(() => { if (movil || ventana) medir(); colocarScroll(); }, ms));
    };
    colocar();
  };

  // Dice al editor qué campos tiene de verdad esta sección.
  useEffect(() => {
    const sec = marco.current?.contentDocument?.querySelector(selector);
    if (listo && sec && onDisponibles) onDisponibles(camposDisponibles(sec, omitir, tituloSel));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, selector, omitir.join(), tituloSel]);

  // Colores propios de esta sección (fondo, acentos, botones): un <style> con el selector como alcance (regla 13).
  useEffect(() => {
    const win = marco.current?.contentWindow;
    const doc = marco.current?.contentDocument;
    if (!doc || !win || !listo) return;
    const aplicar = () => {
      // Se analiza sin los colores propios puestos, para leer los de la plantilla.
      doc.getElementById("miiles-colores")?.remove();
      const an = analizarSeccion(doc, selector);
      if (an) { onBotones?.(an.botones); onAnalisis?.(an); }
      const sec = doc.querySelector(selector);
      let zona: { arriba: number; abajo: number } | null = null;
      if (sec) {
        const z = zonaSeccion(win, selector);
        if (z) {
          const r = sec.getBoundingClientRect();
          const arriba = r.top + win.scrollY - z.top;
          zona = { arriba: Math.max(0, arriba), abajo: Math.max(0, z.top + z.alto - (r.top + win.scrollY + r.height)) };
        }
      }
      const capas = Array.from(doc.querySelectorAll(`${selector}[data-miiles-fondo], ${selector} [data-miiles-fondo]`)).map((el) => ({ i: el.getAttribute("data-miiles-fondo")!, grad: el.getAttribute("data-miiles-grad") }));
      const css = cssColores(carpeta, selector, colores, zona, true, capas);
      if (!css) return;
      const st = doc.createElement("style");
      st.id = "miiles-colores";
      st.textContent = css;
      doc.head.appendChild(st);
    };
    aplicar();
    const ts = [900, 2200].map((ms) => setTimeout(aplicar, ms));
    // Lo que aparece con animaciones al hacer scroll se vuelve a analizar cuando la sección se mueve (con pausa).
    let espera = 0;
    const alMover = () => { clearTimeout(espera); espera = window.setTimeout(aplicar, 600); };
    win.addEventListener("scroll", alMover, { passive: true });
    return () => { ts.forEach(clearTimeout); clearTimeout(espera); win.removeEventListener("scroll", alMover); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(colores ?? {}), listo, selector, carpeta]);

  // Colores de la marca: el principal y los secundarios van a las variables de la plantilla.
  useEffect(() => {
    const doc = marco.current?.contentDocument;
    if (!doc || !color || !listo) return;
    Object.entries(VARIABLES[carpeta]?.(color, secundarios) ?? {}).forEach(([k, v]) => doc.documentElement.style.setProperty(k, v));
    // Regla 15: ilustraciones, gráficas, íconos y figuras de la sección también toman los colores de la marca.
    // Se repite un poco después porque varias plantillas pintan sus objetos con animaciones al cargar.
    const tintar = () => tintarConMarca(doc, selector, [color, ...secundarios]);
    const raf = requestAnimationFrame(tintar);
    const ts = [1200, 3000].map((ms) => setTimeout(tintar, ms));
    return () => { cancelAnimationFrame(raf); ts.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, secundarios.join(), listo, carpeta, selector]);

  // Tipografía de la marca, por nivel: cada texto se marca como h1/h2/h3/p (por etiqueta o tamaño) y toma su fuente.
  const clave = JSON.stringify(fuentes ?? {}) + (fuente ?? "") + googles.join() + (fuenteGoogle ?? "");
  useEffect(() => {
    const doc = marco.current?.contentDocument;
    if (!doc || !listo) return;
    doc.getElementById("miiles-fuente")?.remove();
    const porNivel: Partial<Record<Nivel, string>> = { h1: fuentes?.h1 || fuente, h2: fuentes?.h2 || fuente, h3: fuentes?.h3 || fuente, p: fuentes?.p || fuente, boton: fuentes?.boton || fuente };
    if (!Object.values(porNivel).some(Boolean)) return;
    for (const g of [...googles, ...(fuenteGoogle ? [fuenteGoogle] : [])]) {
      if (doc.getElementById(`gf-${g}`)) continue;
      const l = doc.createElement("link");
      l.id = `gf-${g}`;
      l.rel = "stylesheet";
      l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(g).replace(/%20/g, "+")}&display=swap`;
      doc.head.appendChild(l);
    }
    const marcar = () => marcarNiveles(doc.body, ANCHO);
    marcar();
    const st = doc.createElement("style");
    st.id = "miiles-fuente";
    // Las variables generales de la plantilla solo toman la tipografía general; cada nivel va por su regla.
    st.textContent = (fuente ? `:root{${VARS_FUENTE.map((v) => `${v}:${fuente}`).join(";")}}\n` : "") + cssNiveles(porNivel);
    doc.head.appendChild(st);
    // Algunas plantillas pintan texto después (animaciones, React): se vuelve a marcar un par de veces.
    const ts = [800, 2000].map((ms) => setTimeout(marcar, ms));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, listo]);

  // Aplica lo editado (solo lo que cambió respecto del texto original de la plantilla).
  useEffect(() => {
    const doc = marco.current?.contentDocument;
    const sec = doc?.querySelector(selector);
    if (!doc || !sec) return;
    if (!omitir.includes("titulo") && hoja.t && hoja.t !== inicial.titulo) {
      const propio = tituloSel ? sec.querySelector(tituloSel) : null;
      if (propio) ponerTitulo(propio, hoja.t); else aplicar(sec, "titulo", hoja.t);
    }
    if (!omitir.includes("texto") && hoja.x && hoja.x !== inicial.texto) aplicar(sec, "texto", hoja.x);
    Object.entries(hoja.campos ?? {}).forEach(([id, v]) => { if (v.trim() && !omitir.includes(id)) aplicar(sec, id, v); });
  }, [hoja.t, hoja.x, hoja.campos, listo, selector, inicial.titulo, inicial.texto, omitir.join(), tituloSel]);

  return (
    <div ref={caja} className="relative w-full bg-white" style={{ aspectRatio: `${ANCHO} / ${altoVivo}`, overflow: "clip" }}>
      {/* Con ventana: el vidrio mide lo que el lienzo visible y el lienzo lo mueve (ver src/lib/ventanaSeccion.ts). */}
      <div data-ventana={ventana ? "" : undefined} className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: ventana ?? "100%" }}>
      <iframe
        ref={marco}
        key={`${carpeta}-${selector}-${movil ? "m" : "d"}`}
        src={`/constructor-demo/plantillas/${carpeta}/index.html`}
        title="Sección de la plantilla"
        onLoad={alCargar}
        className="absolute left-0 top-0 border-0 bg-white"
        data-escala={escala}
        data-sel={selector}
        style={{ width: ANCHO, height: ventana ? Math.round(ventana / escala) : altoVivo, transform: `scale(${escala})`, transformOrigin: "0 0", opacity: listo ? 1 : 0, transition: "opacity .25s" }}
      />
      </div>
    </div>
  );
}
