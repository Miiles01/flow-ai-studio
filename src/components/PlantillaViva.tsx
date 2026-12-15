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

export default function PlantillaViva({ carpeta, selector, alto, inicial, hoja, omitir = [], color, secundarios = [], fuente, fuenteGoogle, fuentes, googles = [], tituloSel, onDisponibles, movil = false, ventana }: {
  carpeta: string; selector: string; alto: number; inicial: { titulo: string; texto: string }; hoja: CamposHoja; omitir?: string[]; color?: string;
  /** Los demás colores de la marca, en orden. */ secundarios?: string[];
  /** Familia CSS elegida («» = la de la plantilla) y, si es de Google, su nombre para cargarla dentro del iframe. */ fuente?: string; fuenteGoogle?: string;
  /** Tipografía por nivel (títulos H1, subtítulos H2, H3, descripciones) y las de Google que hay que cargar. */ fuentes?: Partial<Record<Nivel, string>>; googles?: string[];
  tituloSel?: string; onDisponibles?: (ids: string[]) => void;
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
    // Regla 4: una pantalla de espacio al final, para que las últimas secciones puedan subir hasta arriba.
    if (ventana && !doc.getElementById("miiles-espacio")) {
      const esp = doc.createElement("div");
      esp.id = "miiles-espacio";
      esp.style.cssText = "height:100vh;pointer-events:none";
      doc.body.appendChild(esp);
    }
    // Sin loaders por ahora: algunas plantillas esconden el hero hasta que su intro termina; se quita esa marca.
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

  // Colores de la marca: el principal y los secundarios van a las variables de la plantilla.
  useEffect(() => {
    const doc = marco.current?.contentDocument;
    if (!doc || !color || !listo) return;
    Object.entries(VARIABLES[carpeta]?.(color, secundarios) ?? {}).forEach(([k, v]) => doc.documentElement.style.setProperty(k, v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, secundarios.join(), listo, carpeta]);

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
