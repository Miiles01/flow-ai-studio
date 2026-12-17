/*
  BOCETO (no va a producción todavía): constructor de páginas de Miiles, estilo Canva.
  Cada sección es un bloque vivo (código) que usa el color y la tipografía de la página, como
  funcionaría de verdad. El centro muestra la página completa; ahí se selecciona, sube, baja,
  duplica o quita cada sección. La vista previa muestra smooth scroll y las secciones que se enciman.
  Todo se mide en cqw (ancho del contenedor), así la misma sección sirve de miniatura y de página.
*/
import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Textarea } from "@/components/ui/textarea";
import CardWheelFan from "@/components/CardWheelFan";
import ColorPicker from "@/components/ColorPicker";
import { QuickSettings } from "@/components/QuickSettings";
import { STUDIO_TEMPLATES, type StudioTemplate } from "@/lib/studio";
import { marcarNiveles, NIVELES, NIVELES_ID, type Nivel } from "@/lib/nivelesTexto";
import { ModoAnimado } from "./constructor-secciones/tipos";
import { estadoDe, SOLO_PUBLICADAS } from "./constructor-secciones/estado";
import { colocarVentana } from "@/lib/ventanaSeccion";
import PlantillaViva, { type ColoresHoja, type BotonSeccion, type AnalisisSeccion, fondoCss, cssColores, botonesDe, ponerComentariosEditar, SEL_BOTON } from "@/components/PlantillaViva";
import { SECCIONES_REALES, SELECTORES_GENERADOS } from "./constructorCatalogo";

// Secciones reales que se muestran VIVAS (iframe de la plantilla) en el centro, para que lo editado se vea al instante.
// El orden sigue al de las secciones de cada plantilla en el catálogo (v19-0, v19-1…). En Bloom no hay color de marca que aplicar (es blanco y negro). En Peek, «Sobre mí» no cambia su etiqueta: el texto largo es el título.
const VIVAS: Record<string, string[]> = {
  ...SELECTORES_GENERADOS,
  "19": ["#inicio", "#sobre-mi", "#marcas", "#mi-trabajo", "section.cta", "#nichos", "#testimonios", "#contacto"],
  "21": ["#inicio", "section.story", "section.chapter:not([id])", "#marcas", "#nichos", "section.window", "#testimonios", "#contacto"],
  "25": ["#inicio", "#sobre-mi", "#trabajo", "#marcas", "#nichos", "#testimonios", "#contacto"],
  "26": ["section.portada", "#sobre-mi", "div.crear-scroll", "section.trabajos", "section[class*=\"z-[2]\"]", "section.mwg-testimonios", "section.pt-24"],
  "23": ["section.hero", "#trabajo", "#sobre-mi", "section.art", "#marcas", "#nichos", "#testimonios", "#contacto", "footer.foot"],
};
const OMITIR: Record<string, string[]> = { "v26-1": ["texto"], "v21-2": ["titulo"], "v26-2": ["titulo"] };
// Secciones cuyo título no es un h1/h2: dónde está.
const TITULO_SEL: Record<string, string> = { "v23-2": ".about", "v23-3": ".art__t", "v23-8": ".foot__name", "v25-1": ".intro__texto", "v25-6": ".footer__frase" };
const vivaDe = (id: string) => {
  const m = id.match(/^v(\d+)-(\d+)$/);
  const selector = m && VIVAS[m[1]]?.[Number(m[2])];
  const real = SECCIONES_REALES.find((r) => r.id === id);
  return m && selector && real ? { carpeta: `ugc-v${m[1]}`, selector, alto: real.alto as number, titulo: real.titulo as string, omitir: OMITIR[id] ?? [], tituloSel: TITULO_SEL[id] } : null;
};
import {
  ArrowDown, ArrowLeft, ArrowUp, Blocks, Bot, Check, ChevronDown, ClipboardPaste, Copy, CopyPlus, Download, RotateCw, Undo2, Redo2, ArrowUpDown, GripVertical, ListPlus, Replace, MoreHorizontal, Eye, Image as ImageIcon, LayoutTemplate, Maximize2, Monitor,
  PanelLeftClose, Palette, Pencil, Plus, Search, Smartphone, Sparkles, Trash2, Type, X,
} from "lucide-react";

const F = "/constructor-demo/fotos/";
const M = "/constructor-demo/marcas/";
// Datos de ejemplo: en la app salen del perfil (profiles.bio y profiles.niche).
const BIO_DEMO = "Soy Laura, creadora UGC en la Ciudad de México. Convierto productos en videos que se sienten como la recomendación de una amiga: honestos, cercanos y hechos para vender.";
const NICHOS = ["Moda", "Skincare", "Lifestyle", "Belleza", "Tecnología", "Fitness", "Hogar", "Comida", "Viajes", "UGC"];
const CANALES = ["Instagram", "TikTok", "Twitter / X", "YouTube", "LinkedIn", "Pinterest", "Web"];
type Tipo = "Portada" | "Sobre mí" | "Números" | "Marcas" | "Trabajos" | "Nichos" | "Precios" | "Testimonios" | "Llamado" | "Preguntas" | "Contacto";
type Transicion = "normal" | "encima" | "desvanecer" | "revelar";
/** Pasos para el agente cuando copias UNA sección (Recrear esta sección): primero vista previa, luego preguntas. */
const PASOS_SECCION = [
  "Sigue estos pasos en orden:",
  "1. Vista previa primero: muéstrame esta sección tal como viene, con mis colores y mi tipografía, antes de cambiar nada.",
  "2. Pregúntame qué cambiar: en el código hay partes marcadas con EDITAR (textos, fotos, videos, logos y enlaces). Hazme las preguntas juntas, en una lista corta, y espera mis respuestas. No inventes datos ni uses las fotos de ejemplo.",
  "3. Aplica mis cambios y muéstrame cómo quedó. Repite hasta que esté conforme.",
  "4. Cuando te diga que está lista, dame el código final para pegarlo en mi página. Si tienes el conector de Miiles, pregúntame si quiero agregarla a mi página de Miiles.",
].join("\n");
/** Pasos para el agente con el zip de toda la página (prompt de Descargar y LEEME.txt). */
const PASOS_PAGINA = [
  "Sigue estos pasos en orden:",
  "1. Revisa el conector. Confirma que el conector de Miiles está conectado en este chat (sus herramientas se llaman save_page_files, publish_page y list_my_pages). Si no aparece, no sigas: dime que lo conecte desde miiles.app/conecta-tu-ia y espera a que te avise.",
  "2. Lee todo el zip: primero LEEME.txt y luego miiles.json. Ahí vienen las secciones en orden, el código de referencia de cada una, mis colores (el primero es el principal), mi tipografía por nivel, la transición de cada sección y los colores propios de cada sección.",
  "3. Vista previa primero: arma la página tal como viene (con los textos y fotos de ejemplo), con mis colores y mi tipografía, y muéstramela antes de cambiar nada.",
  "4. Pregúntame qué cambiar. Ve sección por sección por lo marcado con EDITAR: mi nombre, a qué me dedico, mis textos, mis fotos y videos, las marcas con las que he trabajado, testimonios, datos de contacto y redes. Haz preguntas cortas, agrupadas por sección, y espera mis respuestas. No inventes datos ni dejes las fotos de ejemplo en la versión final; si algo no lo tengo, déjalo marcado y avísame.",
  "5. Aplica mis cambios y muéstrame la vista previa actualizada. Respeta el orden de las secciones, el diseño, las animaciones, mis colores (también en ilustraciones, gráficas, íconos y figuras) y mi tipografía. Sin loader ni pantalla de carga. Revisa que se vea bien en celular. Repite hasta que esté conforme.",
  "6. Pregúntame: «¿Listo para publicar?». No publiques hasta que te diga «publicar».",
  "7. Publica: guárdala con save_page_files, confirma con list_my_pages que de verdad quedó guardada, publícala con publish_page y dame el enlace final.",
  "Si algo falla (el conector no responde, un archivo no se sube o hay un error al guardar o publicar), no me digas que ya quedó: dime en qué paso fue, el error exacto que te dio y qué intentaste. Inténtalo una vez más; si sigue fallando, dime qué hacer.",
].join("\n\n");
/** Colores propios de una sección en palabras y HEX, para el texto que se copia y el LEEME. */
const coloresEnTexto = (c: ColoresHoja | undefined, nombresBotones: BotonSeccion[]): string => {
  if (!c) return "";
  const partes: string[] = [];
  if (c.degradado?.length) partes.push(`fondo en degradado ${c.degradado.map((x, i) => `${x.toUpperCase()}${c.posiciones?.[i] !== undefined ? ` ${c.posiciones[i]}%` : ""}`).join(" → ")}`);
  else if (c.fondo) partes.push(`fondo ${c.fondo.toUpperCase()}`);
  if (c.texto) partes.push(`texto ${c.texto.toUpperCase()}`);
  if (c.acento) partes.push(`acentos ${c.acento.toUpperCase()}`);
  if (c.botones) partes.push(`botones ${c.botones.toUpperCase()}`);
  for (const [i, col] of Object.entries(c.boton ?? {})) if (col) partes.push(`botón «${nombresBotones.find((x) => String(x.i) === i)?.nombre ?? "#" + i}» ${col.toUpperCase()}`);
  return partes.length ? `Colores de esta sección: ${partes.join(" · ")}.` : "";
};
// Lo que se eligió en los pasos y llega a las secciones (la descripción no: se edita a mano en el constructor).
type Marca = { fuentes?: Partial<Record<Nivel, string>>; colores: string[]; nichos: string[]; medio: "telefono" | "correo" | "ambos"; telefono: string; correo: string; redes: { canal: string; valor: string }[] };
const MarcaCtx = createContext<Marca | null>(null);
type Ctx = { c: string; f: string; t: string; x: string; movil: boolean; marcas?: string[]; m?: Marca; campos?: Record<string, string> };
/** Segundo color de la marca (o el principal si solo hay uno). */
const c2De = (k: Ctx) => k.m?.colores[1] ?? k.c;
// `campos`: textos propios de la sección (si los trae, el editor muestra esos en lugar de los de su categoría).
type Seccion = { id: string; img?: string; tipo: Tipo; plantilla: string; nombre: string; titulo: string; texto: string; fuente: string; render: (k: Ctx) => JSX.Element; campos?: CampoSeccion[] };
type Hoja = { uid: string; s: Seccion; t: string; x: string; transicion: Transicion; marcas?: string[]; campos?: Record<string, string>; colores?: ColoresHoja };

const SANS = "'Manrope', Helvetica, Arial, sans-serif";
const SERIF = "'Instrument Serif', Georgia, serif";
const GROT = "'Cabinet Grotesk', 'Manrope', sans-serif";
// Tipografías para la marca: las del proyecto, algunas del sistema y las instaladas en esta Mac.
// Ojo: las instaladas solo se ven en esta computadora. En producción hay que cargar sus archivos web.
const FUENTES_MARCA: [string, string][] = [
  ["Manrope", SANS],
  ["Instrument Serif", SERIF],
  ["Cabinet Grotesk", GROT],
  ["Syne", "'Syne', sans-serif"],
  ["Georgia", "Georgia, 'Times New Roman', serif"],
  ["Helvetica", "Helvetica, Arial, sans-serif"],
  ["Satoshi", "'Satoshi', 'Manrope', sans-serif"],
  ["Clash Display", "'Clash Display', 'Manrope', sans-serif"],
  ["Clash Grotesk", "'Clash Grotesk', 'Manrope', sans-serif"],
  ["Zodiak", "'Zodiak', Georgia, serif"],
  ["Neue Haas Grotesk", "'Neue Haas Grotesk Text Pro', 'Manrope', sans-serif"],
  ["Metropolis", "'Metropolis', 'Manrope', sans-serif"],
  ["Poppins", "'Poppins', 'Manrope', sans-serif"],
];
// Las más usadas de Google Fonts, agrupadas con nombres fáciles. Se cargan desde Google al llegar al paso de tipografía.
// Un tercer valor = familia propia (las de Miiles, que no se piden a Google).
const CATEGORIAS_GOOGLE: { id: string; nombre: string; ayuda: string; fuentes: ([string, string] | [string, string, string])[] }[] = [
  { id: "moderna", nombre: "Moderna", ayuda: "Limpias y actuales, para casi todo.", fuentes: [
    ["Manrope", "sans-serif", SANS], ["Cabinet Grotesk", "sans-serif", GROT], ["Satoshi", "sans-serif", "'Satoshi', 'Manrope', sans-serif"],
    ["Clash Grotesk", "sans-serif", "'Clash Grotesk', 'Manrope', sans-serif"], ["Metropolis", "sans-serif", "'Metropolis', 'Manrope', sans-serif"],
    ["Inter", "sans-serif"], ["Poppins", "sans-serif"], ["Montserrat", "sans-serif"], ["DM Sans", "sans-serif"], ["Plus Jakarta Sans", "sans-serif"],
    ["Outfit", "sans-serif"], ["Urbanist", "sans-serif"], ["Sora", "sans-serif"], ["Space Grotesk", "sans-serif"], ["Figtree", "sans-serif"],
  ] },
  { id: "minimalista", nombre: "Minimalista", ayuda: "Ligeras y discretas, dejan hablar a tus fotos.", fuentes: [
    ["Helvetica", "sans-serif", "Helvetica, Arial, sans-serif"], ["Neue Haas Grotesk", "sans-serif", "'Neue Haas Grotesk Text Pro', 'Manrope', sans-serif"],
    ["Work Sans", "sans-serif"], ["Karla", "sans-serif"], ["Jost", "sans-serif"], ["Lexend", "sans-serif"],
    ["Raleway", "sans-serif"], ["Nunito Sans", "sans-serif"], ["IBM Plex Sans", "sans-serif"], ["Mulish", "sans-serif"],
  ] },
  { id: "elegante", nombre: "Elegante", ayuda: "Finas y de lujo, para moda y belleza.", fuentes: [
    ["Instrument Serif", "serif", SERIF], ["Zodiak", "serif", "'Zodiak', Georgia, serif"],
    ["Playfair Display", "serif"], ["Cormorant Garamond", "serif"], ["Bodoni Moda", "serif"], ["Cinzel", "serif"],
    ["Italiana", "serif"], ["Marcellus", "serif"], ["DM Serif Display", "serif"], ["Gilda Display", "serif"],
  ] },
  { id: "editorial", nombre: "Editorial", ayuda: "Como de revista: se leen bien y se ven serias.", fuentes: [
    ["Georgia", "serif", "Georgia, 'Times New Roman', serif"], ["Lora", "serif"], ["Merriweather", "serif"], ["Libre Baskerville", "serif"], ["EB Garamond", "serif"],
    ["Fraunces", "serif"], ["Crimson Pro", "serif"], ["Newsreader", "serif"], ["Spectral", "serif"],
  ] },
  { id: "impactante", nombre: "Impactante", ayuda: "Gruesas y grandes, para títulos que se notan.", fuentes: [
    ["Clash Display", "sans-serif", "'Clash Display', 'Manrope', sans-serif"], ["Bebas Neue", "sans-serif"], ["Anton", "sans-serif"], ["Oswald", "sans-serif"], ["Archivo Black", "sans-serif"],
    ["Unbounded", "sans-serif"], ["Big Shoulders Display", "sans-serif"], ["Syne", "sans-serif"],
  ] },
  { id: "divertida", nombre: "Divertida", ayuda: "Redondas y alegres, para marcas con juego.", fuentes: [
    ["Fredoka", "sans-serif"], ["Baloo 2", "sans-serif"], ["Chewy", "cursive"], ["Bungee", "sans-serif"], ["Lilita One", "sans-serif"], ["Comfortaa", "sans-serif"],
  ] },
  { id: "a-mano", nombre: "Escrita a mano", ayuda: "Como una firma o una nota: cercanas y personales.", fuentes: [
    ["Dancing Script", "cursive"], ["Pacifico", "cursive"], ["Great Vibes", "cursive"], ["Caveat", "cursive"],
    ["Satisfy", "cursive"], ["Allura", "cursive"], ["Sacramento", "cursive"],
  ] },
  { id: "retro", nombre: "Retro", ayuda: "Con aire de otra época: setentas, máquina de escribir.", fuentes: [
    ["Abril Fatface", "serif"], ["Shrikhand", "cursive"], ["Monoton", "cursive"], ["Space Mono", "monospace"], ["Courier Prime", "monospace"], ["Righteous", "sans-serif"],
  ] },
];
const familiaDe = (f: [string, string] | [string, string, string]) => f[2] ?? `'${f[0]}', ${f[1]}`;
const FUENTES_GOOGLE: [string, string, string][] = CATEGORIAS_GOOGLE.flatMap((c) => c.fuentes.map((f) => [f[0], familiaDe(f), c.id] as [string, string, string]));
/** Solo las que se piden a Google (las de Miiles ya están en el proyecto o en esta Mac). */
const SOLO_GOOGLE = CATEGORIAS_GOOGLE.flatMap((c) => c.fuentes.filter((f) => !f[2]).map((f) => f[0]));
/** Pide a Google cada fuente una sola vez (una hoja por fuente: si una falla, las demás cargan). */
function cargarFuentesGoogle() {
  for (const nombre of SOLO_GOOGLE) {
    const id = `gf-${nombre.replace(/\s+/g, "-")}`;
    if (document.getElementById(id)) continue;
    const l = document.createElement("link");
    l.id = id;
    l.rel = "stylesheet";
    l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(nombre).replace(/%20/g, "+")}&display=swap`;
    document.head.appendChild(l);
  }
}
const nombreFuente = (familia: string) =>
  [...FUENTES, ...FUENTES_MARCA].find((f) => f[1] === familia)?.[0] ?? FUENTES_GOOGLE.find((f) => f[1] === familia)?.[0];
const PALETA: [string, string][] = [
  ["Rojo", "#FF3B30"],
  ["Naranja", "#FF8A00"],
  ["Amarillo", "#F0E241"],
  ["Verde", "#00FF94"],
  ["Turquesa", "#22D3EE"],
  ["Azul", "#4059F1"],
  ["Violeta", "#8B5CF6"],
  ["Rosa", "#FBB6BA"],
  ["Negro", "#000000"],
];
// Galería después del color: otros ejemplos con los que comparar la marca.
const EJEMPLOS_MARCA: { c: string; f: string; nombre: string; texto: string }[] = [
  { c: "#111111", f: SANS, nombre: "Ana", texto: "Portafolio de Ana, fotógrafa" },
  { c: "#E8577E", f: SERIF, nombre: "Sofía", texto: "Portafolio de Sofía, creadora" },
  { c: "#2F8F6B", f: SANS, nombre: "Inés", texto: "Portafolio de Inés, ceramista" },
  { c: "#C9A227", f: SERIF, nombre: "Vera", texto: "Portafolio de Vera, ilustradora" },
  { c: "#4059F1", f: GROT, nombre: "Mario", texto: "Portafolio de Mario, diseñador" },
  { c: "#5E0C0C", f: SANS, nombre: "Diego", texto: "Portafolio de Diego, músico" },
  { c: "#1B3A8C", f: GROT, nombre: "Camila", texto: "Portafolio de Camila, arquitecta" },
  { c: "#C4623F", f: SANS, nombre: "Leo", texto: "Portafolio de Leo, chef" },
];
/** HSL → #RRGGBB (para armar las variantes de cada color). */
const hexDeHsl = (h: number, s: number, l: number) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
};
/** Familias de color con sus variantes, de claro a oscuro («Agregar otros colores» en Marca). */
const FAMILIAS: { nombre: string; h: number; s: number }[] = [
  { nombre: "Rojo", h: 4, s: 0.82 }, { nombre: "Naranja", h: 28, s: 0.92 }, { nombre: "Amarillo", h: 52, s: 0.88 },
  { nombre: "Verde", h: 142, s: 0.6 }, { nombre: "Turquesa", h: 182, s: 0.62 }, { nombre: "Azul", h: 228, s: 0.8 },
  { nombre: "Violeta", h: 264, s: 0.7 }, { nombre: "Rosa", h: 334, s: 0.75 }, { nombre: "Neutro", h: 30, s: 0.06 },
];
const LUCES = [0.88, 0.76, 0.62, 0.5, 0.38, 0.24];
const VARIANTES = FAMILIAS.map((f) => ({ nombre: f.nombre, colores: LUCES.map((l) => hexDeHsl(f.h, f.s, f.nombre === "Neutro" ? [0.96, 0.84, 0.68, 0.5, 0.3, 0.1][LUCES.indexOf(l)] : l)) }));
/** Nombre de un color: el de la paleta si está; si no, su familia con «claro» u «oscuro». */
const nombreColor = (hex: string) => {
  const exacto = PALETA.find(([, h]) => h.toLowerCase() === hex.toLowerCase())?.[0];
  if (exacto) return exacto;
  if (hex.toUpperCase() === "#FDF8EC") return "Crema";
  const c = hex.replace("#", "");
  if (c.length < 6) return "Personalizado";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (sat < 0.12) return l > 0.9 ? "Blanco" : l < 0.12 ? "Negro" : l > 0.6 ? "Gris claro" : l < 0.35 ? "Gris oscuro" : "Gris";
  const h = ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
  const fam = h < 15 || h >= 345 ? "Rojo" : h < 40 ? "Naranja" : h < 70 ? "Amarillo" : h < 160 ? "Verde" : h < 200 ? "Turquesa" : h < 250 ? "Azul" : h < 290 ? "Violeta" : "Rosa";
  return fam + (l > 0.7 ? " claro" : l < 0.35 ? " oscuro" : "");
};
const contraste = (hex: string) => {
  const c = (hex.match(/#[0-9a-f]{6}/i)?.[0] ?? "#4059F1").replace("#", "");
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#FFFFFF";
};
const base: CSSProperties = { width: "100%", position: "relative", overflow: "hidden", background: "#fff", color: "#111", fontFamily: SANS };
const t = (cqw: number) => `${cqw}cqw`;
// mezcla el color principal con blanco (fondos suaves)
const suave = (hex: string, a = 0.14) => `color-mix(in srgb, ${hex} ${Math.round(a * 100)}%, white)`;
const Img = ({ src, style }: { src: string; style?: CSSProperties }) => <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...style }} />;

const VIVOS: Seccion[] = [
  {
    id: "portada-peek", tipo: "Portada", plantilla: "Miiles", nombre: "Foto arriba, palabra gigante", titulo: "Portafolio", texto: "", fuente: GROT,
    render: ({ c, f, t: ti }) => (
      <div style={{ ...base, aspectRatio: "16 / 10" }}>
        <div style={{ height: "62%" }}><Img src={F + "portada.webp"} style={{ objectPosition: "center 30%" }} /></div>
        <div style={{ position: "absolute", left: t(3), bottom: t(1), fontFamily: f, fontWeight: 600, fontSize: t(14.5), lineHeight: 0.9, letterSpacing: "-0.04em" }}>{ti}</div>
        <div style={{ position: "absolute", right: t(3), bottom: t(3), width: t(2), height: t(2), background: c }} />
      </div>
    ),
  },
  {
    id: "portada-nube", tipo: "Portada", plantilla: "Miiles", nombre: "Nombre gigante sobre foto", titulo: "Laura", texto: "+18K seguidores · +40 marcas", fuente: SERIF,
    render: ({ c, f, t: ti, x }) => (
      <div style={{ ...base, aspectRatio: "16 / 10", background: "#5a5856" }}>
        <Img src={F + "hero.jpg"} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ fontFamily: f, fontSize: t(24), lineHeight: 0.8, color: suave(c, 0.45), letterSpacing: "-0.03em" }}>{ti}</div>
        </div>
        <div style={{ position: "absolute", right: t(4), top: t(16), color: "#fff", fontSize: t(1.6) }}>{x}</div>
      </div>
    ),
  },
  {
    id: "portada-collage", tipo: "Portada", plantilla: "Miiles", nombre: "Palabra y collage de fotos", titulo: "Portafolio", texto: "Hola, soy Laura, creadora de contenido UGC en México.", fuente: SERIF,
    render: ({ c, f, t: ti, x, movil }) => (
      <div style={{ ...base, aspectRatio: "16 / 10", padding: t(3) }}>
        <div style={{ fontFamily: f, fontSize: t(15), lineHeight: 0.9, letterSpacing: "-0.03em" }}>{ti}</div>
        <p style={{ fontSize: t(1.5), maxWidth: t(26), marginTop: t(2) }}>{x}</p>
        <div style={{ position: "absolute", right: t(3), bottom: t(3), display: "flex", alignItems: "flex-end", gap: t(1), width: movil ? "90%" : "62%" }}>
          {["intro-1", "poster-2", "intro-2", "poster-3"].map((p, i) => (
            <div key={p} style={{ flex: 1, height: t([12, 20, 15, 24][i]), background: i === 2 ? c : "#eee" }}>{i !== 2 && <Img src={F + p + ".jpg"} />}</div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "sobre-frase", tipo: "Sobre mí", plantilla: "Miiles", nombre: "Frase grande con resaltado", titulo: "Soy Laura, creadora UGC en la Ciudad de México.", texto: "Convierto productos en videos que se sienten como la recomendación de una amiga.", fuente: GROT,
    render: ({ c, f, t: ti, x }) => (
      <div style={{ ...base, aspectRatio: "16 / 10", padding: `${t(7)} ${t(6)}` }}>
        <p style={{ fontSize: t(1.2), color: "#888" }}>Sobre mí</p>
        <p style={{ fontFamily: f, fontWeight: 500, fontSize: t(4.4), lineHeight: 1.12, letterSpacing: "-0.02em", marginTop: t(2) }}>
          {ti} <span style={{ background: suave(c, 0.35), padding: "0 .15em" }}>{x}</span>
        </p>
      </div>
    ),
  },
  {
    id: "sobre-historia", tipo: "Sobre mí", plantilla: "Miiles", nombre: "Historia corta", titulo: "Una colección de historias reales que hacen que la gente compre", texto: "No hago anuncios que se sienten anuncio: grabo tu producto en mi vida diaria.", fuente: SANS,
    render: ({ c, f, t: ti, x }) => (
      <div style={{ ...base, aspectRatio: "16 / 10", background: "#f7f5f0", padding: `${t(8)} ${t(8)}`, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ width: t(2), height: t(2), background: c, marginBottom: t(2) }} />
        <p style={{ fontFamily: f, fontWeight: 600, fontSize: t(3.4), lineHeight: 1.15, maxWidth: t(50) }}>{ti}</p>
        <p style={{ fontSize: t(1.5), color: "#666", maxWidth: t(45), marginTop: t(2) }}>{x}</p>
      </div>
    ),
  },
  {
    id: "numeros", tipo: "Números", plantilla: "Miiles", nombre: "Seguidores, marcas y videos", titulo: "", texto: "", fuente: SANS,
    render: ({ c, f, movil }) => (
      <div style={{ ...base, aspectRatio: "16 / 6", display: "grid", gridTemplateColumns: movil ? "1fr" : "repeat(3,1fr)", alignItems: "center", padding: `0 ${t(6)}` }}>
        {[["+18K", "Seguidores"], ["+40", "Marcas"], ["+300", "Videos"]].map(([n, l]) => (
          <div key={l}><div style={{ width: t(2), height: t(2), background: suave(c, 0.5) }} /><div style={{ fontFamily: f, fontSize: t(6), fontWeight: 500, marginTop: t(1) }}>{n}</div><div style={{ fontSize: t(1.3), color: "#777" }}>{l}</div></div>
        ))}
      </div>
    ),
  },
  {
    id: "marcas", tipo: "Marcas", plantilla: "Miiles", nombre: "Cuadrícula de logos", titulo: "Marcas que ya confiaron en mí", texto: "", fuente: SANS,
    render: ({ c, f, t: ti, movil, marcas }) => (
      <div style={{ ...base, aspectRatio: "16 / 9", background: "#f4f4f2", padding: `${t(6)} ${t(7)}`, textAlign: "center" }}>
        <p style={{ fontSize: t(1.2), color: c }}>Marcas</p>
        <p style={{ fontFamily: f, fontSize: t(4), fontWeight: 500, marginTop: t(1) }}>{ti}</p>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${movil ? 2 : 4},1fr)`, gap: t(1), marginTop: t(4) }}>
          {marcas
            ? marcas.slice(0, 8).map((m, i) => (
                <div key={i} style={{ background: "#fff", height: t(7), display: "flex", alignItems: "center", justifyContent: "center", border: `1px dashed ${m.trim() ? "#e5e7eb" : "#cfcfca"}`, padding: t(0.8) }}>
                  <span style={{ fontFamily: f, fontSize: t(1.4), color: m.trim() ? "#111" : "#a3a3a3", lineHeight: 1.15 }}>{m.trim() || "+"}</span>
                </div>
              ))
            : ["dji-1", "la-roche-posay", "loreal", "samsung-8", "spotify-logo", "versace", "pull-bear-2", "shein"].map((m) => (
                <div key={m} style={{ background: "#fff", height: t(7), display: "flex", alignItems: "center", justifyContent: "center" }}><img src={M + m + ".svg"} alt="" style={{ maxHeight: "36%", maxWidth: "55%" }} /></div>
              ))}
        </div>
      </div>
    ),
  },
  {
    id: "trabajos-fila", tipo: "Trabajos", plantilla: "Miiles", nombre: "Fila de videos", titulo: "Mi trabajo", texto: "", fuente: SERIF,
    render: (k) => { const { f, t: ti, movil } = k; const c = c2De(k); return (
      <div style={{ ...base, aspectRatio: "16 / 10", padding: `${t(5)} ${t(3)}` }}>
        <p style={{ fontFamily: f, fontSize: t(5), letterSpacing: "-0.02em" }}>{ti}</p>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${movil ? 2 : 4},1fr)`, gap: t(1), marginTop: t(3) }}>
          {["poster-1", "poster-2", "poster-3", "poster-4"].map((p, i) => (
            <div key={p}><div style={{ aspectRatio: "9/16" }}><Img src={F + p + ".jpg"} /></div><p style={{ fontSize: t(1.1), marginTop: t(0.8) }}><span style={{ color: c }}>●</span> {["La Roche-Posay", "Samsung", "Zara", "Vichy"][i]}</p></div>
          ))}
        </div>
      </div>
    ); },
  },
  {
    id: "trabajos-tres", tipo: "Trabajos", plantilla: "Miiles", nombre: "Foto grande y texto", titulo: "Mi trabajo", texto: "Reels, anuncios y fotos que no se ven como anuncio.", fuente: SANS,
    render: ({ c, f, t: ti, x }) => (
      <div style={{ ...base, aspectRatio: "16 / 9", display: "grid", gridTemplateColumns: "1fr 1fr", alignItems: "center", gap: t(5), padding: `0 ${t(7)}`, background: "#f5f4f1" }}>
        <div style={{ aspectRatio: "4/3" }}><Img src={F + "intro-1.jpg"} /></div>
        <div><p style={{ fontFamily: f, fontSize: t(4.5), fontWeight: 600 }}>{ti}</p><p style={{ fontSize: t(1.5), color: "#666", marginTop: t(1) }}>{x}</p><p style={{ fontSize: t(1.3), marginTop: t(2), color: c }}>Ver videos →</p></div>
      </div>
    ),
  },
  {
    id: "nichos", tipo: "Nichos", plantilla: "Miiles", nombre: "Los mundos donde me muevo", titulo: "Los mundos donde mejor me muevo", texto: "", fuente: SANS,
    render: ({ c, f, t: ti, movil, m }) => (
      <div style={{ ...base, aspectRatio: "16 / 10", padding: `${t(5)} ${t(6)}`, textAlign: "center" }}>
        <p style={{ fontFamily: f, fontSize: t(4), fontWeight: 600 }}>{ti}</p>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${movil ? 2 : 4},1fr)`, gap: t(1.5), marginTop: t(3), textAlign: "left" }}>
          {/* Los nichos elegidos en el paso 2 (hasta 4); si no hay, los de ejemplo. */}
          {(m?.nichos.length ? m.nichos.slice(0, 4).map((l, i) => [["intro-1", "intro-2", "intro-3", "poster-4"][i], l]) : [["intro-1", "Belleza y skincare"], ["intro-2", "Moda"], ["intro-3", "Bienestar"], ["poster-4", "Lifestyle"]]).map(([p, l], i) => (
            <div key={l}><div style={{ aspectRatio: "4/5" }}><Img src={F + p + ".jpg"} /></div><p style={{ fontSize: t(1.1), color: c, marginTop: t(0.8) }}>0{i + 1}</p><p style={{ fontSize: t(1.4), fontWeight: 600 }}>{l}</p></div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "precios", tipo: "Precios", plantilla: "Miiles", nombre: "Pauta con dos paquetes", titulo: "Pauta", texto: "Precios de ejemplo; cada proyecto se cotiza según alcance.", fuente: GROT,
    render: (k) => { const { c, f, t: ti, x, movil } = k; return (
      <div style={{ ...base, aspectRatio: "16 / 9", display: "grid", gridTemplateColumns: movil ? "1fr" : "1fr 1.3fr", gap: t(4), alignItems: "center", padding: `0 ${t(7)}` }}>
        <div><p style={{ fontFamily: f, fontSize: t(5.5), fontWeight: 600 }}>{ti}</p><p style={{ fontSize: t(1.4), color: "#777", marginTop: t(1) }}>{x}</p></div>
        <div style={{ display: "grid", gap: t(1.5) }}>
          <div style={{ background: suave(c2De(k), 0.3), padding: t(2.5) }}><p style={{ fontSize: t(1.3) }}>Reel o TikTok</p><p style={{ fontFamily: f, fontSize: t(3.5), fontWeight: 600 }}>$3,500</p></div>
          <div style={{ background: c, color: contraste(c), padding: t(2.5) }}><p style={{ fontSize: t(1.3) }}>Campaña</p><p style={{ fontFamily: f, fontSize: t(3.5), fontWeight: 600 }}>$8,000</p></div>
        </div>
      </div>
    ); },
  },
  {
    id: "testimonios", tipo: "Testimonios", plantilla: "Miiles", nombre: "Tres tarjetas", titulo: "Testimonios", texto: "", fuente: GROT,
    render: (k) => { const { c, f, t: ti, movil } = k; return (
      <div style={{ ...base, aspectRatio: "16 / 9", padding: `${t(5)} ${t(6)}` }}>
        <p style={{ fontFamily: f, fontSize: t(4.5), fontWeight: 600, textAlign: "center" }}>{ti}</p>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${movil ? 1 : 3},1fr)`, gap: t(1.5), marginTop: t(3) }}>
          {["Entendió el brief desde la primera llamada.", "Tres ganchos distintos para probar.", "Lo explica mejor que nosotros."].map((q, i) => (
            <div key={q} style={{ background: i === 1 ? c : suave(c2De(k), 0.22), color: i === 1 ? contraste(c) : "#111", padding: t(2.5), minHeight: t(14) }}>
              <p style={{ fontSize: t(1.7), lineHeight: 1.3 }}>“{q}”</p>
              <div style={{ display: "flex", alignItems: "center", gap: t(1), marginTop: t(2) }}><div style={{ width: t(3), height: t(3) }}><Img src={F + `persona-${i + 1}.jpg`} /></div><p style={{ fontSize: t(1.1) }}>{["Mariana López", "Andrés Ruiz", "Sofía Herrera"][i]}</p></div>
            </div>
          ))}
        </div>
      </div>
    ); },
  },
  {
    id: "llamado", tipo: "Llamado", plantilla: "Miiles", nombre: "Pregunta sobre foto", titulo: "¿Contamos juntas la historia de tu marca?", texto: "Escríbeme por WhatsApp", fuente: SERIF,
    render: ({ c, f, t: ti, x, m }) => (
      <div style={{ ...base, aspectRatio: "16 / 9", background: "#222" }}>
        <Img src={F + "podcast.jpg"} style={{ opacity: 0.55 }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: t(8) }}>
          <p style={{ fontFamily: f, fontSize: t(5), lineHeight: 1.05, color: suave(c, 0.4) }}>{ti}</p>
          <span style={{ marginTop: t(3), background: c, color: contraste(c), padding: `${t(1)} ${t(2.5)}`, fontSize: t(1.4) }}>{x === "Escríbeme por WhatsApp" && m?.medio === "correo" ? "Escríbeme por correo" : x}</span>
        </div>
      </div>
    ),
  },
  {
    id: "contacto", tipo: "Contacto", plantilla: "Miiles", nombre: "Cuéntame tu idea", titulo: "Cuéntame tu idea", texto: "hola@lauracreativa.com", fuente: SERIF,
    render: (k) => {
      const { c, f, t: ti, x, m } = k;
      // Contacto del paso 3 (teléfono, correo o ambos) y redes del paso 4, salvo que se haya escrito otro aquí.
      const tel = !m || m.medio !== "correo";
      const mail = !m || m.medio !== "telefono";
      const dato = x !== "hola@lauracreativa.com" || !m ? x : [tel ? m.telefono : "", mail ? m.correo : ""].filter((v) => v.trim()).join(" · ");
      return (
        <div style={{ ...base, aspectRatio: "16 / 9", background: suave(c2De(k), 0.2), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <p style={{ fontFamily: f, fontSize: t(7), letterSpacing: "-0.02em" }}>{ti}</p>
          <p style={{ fontSize: t(1.5), color: "#666", marginTop: t(1) }}>Te respondo en menos de 24 horas.</p>
          <div style={{ display: "flex", gap: t(1), marginTop: t(3) }}>
            {tel && <span style={{ background: c, color: contraste(c), padding: `${t(1)} ${t(2.5)}`, fontSize: t(1.3) }}>WhatsApp</span>}
            {mail && <span style={{ border: `1px solid ${c}`, padding: `${t(1)} ${t(2.5)}`, fontSize: t(1.3) }}>Copiar correo</span>}
          </div>
          <p style={{ fontSize: t(1.8), marginTop: t(3) }}>{dato}</p>
          {!!m?.redes.length && <p style={{ fontSize: t(1.2), color: "#666", marginTop: t(1.2) }}>{m.redes.map((r) => `${r.canal} @${r.valor.replace(/^@/, "")}`).join("  ·  ")}</p>}
        </div>
      );
    },
  },
];

// Secciones reales de las plantillas (Peek, Bloom, Golden, Coral, Studio): se ven tal cual son.
const REALES: Seccion[] = SECCIONES_REALES.map((r) => ({
  id: r.id, img: r.img, tipo: r.tipo as Tipo, plantilla: r.plantilla, nombre: r.titulo, titulo: r.titulo, texto: "", fuente: "",
  render: () => <img src={r.img} alt="" style={{ width: "100%", display: "block" }} />,
}));
// Secciones wireframe de ./constructor-secciones (un archivo por sección, prefijo «w-»): se cargan solas.
// Toman los colores de la marca con roles(); ver constructor-secciones/INSTRUCCIONES.md.
const WIREFRAMES: Seccion[] = Object.entries(import.meta.glob("./constructor-secciones/w-*.tsx", { eager: true }))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, mod]) => (mod as { default: Seccion }).default)
  .filter((x) => x && x.id && x.render)
  // Control de estados (constructor-secciones/estado.ts): en producción solo se muestran las publicadas.
  .filter((x) => !SOLO_PUBLICADAS || estadoDe(x.id) === "publicada");
const CATALOGO: Seccion[] = [...REALES, ...VIVOS, ...WIREFRAMES];
const PLANTILLAS = ["Todas", ...Array.from(new Set(SECCIONES_REALES.map((r) => r.plantilla))), "Miiles"];

const TIPOS: Tipo[] = ["Portada", "Sobre mí", "Números", "Marcas", "Trabajos", "Nichos", "Precios", "Testimonios", "Llamado", "Preguntas", "Contacto"];
// Cada sección tiene una categoría: dice qué papel cumple en la página, no solo su tipo técnico.
const CATEGORIA: Record<Tipo, string> = {
  Portada: "Titular de portada",
  "Sobre mí": "Descripción",
  Números: "Datos",
  Marcas: "Clientes",
  Trabajos: "Carrusel de trabajo",
  Nichos: "Especialidades",
  Precios: "Precios",
  Testimonios: "Testimonios",
  Llamado: "Cierre",
  Preguntas: "Preguntas",
  Contacto: "Contacto",
};
// Campos que trae cada categoría de sección. La categoría manda: una descripción no pide precios.
type CampoSeccion = { id: string; label: string; tipo: "linea" | "parrafo" | "lista"; ayuda?: string; defecto?: string };
const CAMPOS: Record<Tipo, CampoSeccion[]> = {
  Portada: [
    { id: "titulo", label: "Titular", tipo: "linea" },
    { id: "texto", label: "Texto de apoyo", tipo: "parrafo" },
    { id: "boton", label: "Botón", tipo: "linea", ayuda: "Lo que dice el botón de la portada." },
  ],
  "Sobre mí": [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "texto", label: "Descripción", tipo: "parrafo" },
    { id: "boton", label: "Botón", tipo: "linea" },
  ],
  Números: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "cifras", label: "Cifras", tipo: "lista", ayuda: "Una por línea. Ejemplo: 120 mil vistas · TikTok." },
  ],
  Marcas: [{ id: "titulo", label: "Título", tipo: "linea" }],
  Trabajos: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "proyectos", label: "Proyectos", tipo: "lista", ayuda: "Uno por línea." },
  ],
  Nichos: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "especialidades", label: "Especialidades", tipo: "lista", ayuda: "Una por línea." },
  ],
  Precios: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "paquetes", label: "Paquetes", tipo: "lista", ayuda: "Uno por línea: nombre · precio. Ejemplo: Reel o TikTok · $3,500." },
  ],
  Testimonios: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "testimonio", label: "Testimonio", tipo: "parrafo" },
    { id: "autor", label: "Autor", tipo: "linea" },
  ],
  Llamado: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "texto", label: "Texto", tipo: "parrafo" },
    { id: "boton", label: "Botón", tipo: "linea" },
  ],
  Preguntas: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "preguntas", label: "Preguntas", tipo: "lista", ayuda: "Una por línea: pregunta | respuesta." },
  ],
  Contacto: [
    { id: "titulo", label: "Título", tipo: "linea" },
    { id: "contacto", label: "Correo o enlace", tipo: "linea" },
    { id: "texto", label: "Texto de apoyo", tipo: "parrafo" },
  ],
};
const RIEL = [
  { id: "secciones", icon: Blocks, label: "Secciones" }, { id: "plantillas", icon: LayoutTemplate, label: "Páginas" },
  // «Texto» (fuente, tamaño y peso por nivel) queda oculto por ahora; su panel sigue en el código.
  // { id: "texto", icon: Type, label: "Texto" },
  { id: "colores", icon: Palette, label: "Marca" },
];
type NivelTexto = "h1" | "h2" | "p" | "etiqueta";
const ESTILOS_TEXTO: { id: NivelTexto; label: string; ayuda: string; tamanos: number[] }[] = [
  { id: "h1", label: "Títulos", ayuda: "H1", tamanos: [40, 48, 56, 64, 72, 88] },
  { id: "h2", label: "Subtítulos", ayuda: "H2", tamanos: [24, 28, 32, 40, 48] },
  { id: "p", label: "Párrafos", ayuda: "Cuerpo", tamanos: [14, 16, 18, 20, 22] },
  { id: "etiqueta", label: "Etiquetas", ayuda: "Menú y botones", tamanos: [11, 12, 13, 14] },
];
const PESOS: [number, string][] = [[400, "Ligera"], [500, "Normal"], [600, "Media"], [700, "Fuerte"]];
const TRANSICIONES: { id: Transicion; label: string }[] = [{ id: "normal", label: "Ninguna" }, { id: "encima", label: "Superponer" }, { id: "desvanecer", label: "Desvanecer" }, { id: "revelar", label: "Revelar" }];
/** Transición que la sección trae en su plantilla original (p. ej. la foto que se revela en Sunny). */
/** Loader «Armando tu portafolio con…» al elegir plantilla. Apagado por ahora; se prende en otra actualización. */
const LOADER_ARMANDO = false;
const TRANSICION_ORIGINAL: Record<string, Transicion> = { "v22-4": "revelar" };
const COLORES = ["#4059F1", "#111111", "#E8577E", "#C9A227", "#2F8F6B", "#5E0C0C"];
const FUENTES: [string, string][] = [
  ["De cada plantilla", ""],
  ["Cabinet Grotesk", GROT],
  ["Syne", "'Syne', sans-serif"],
  ["Instrument Serif", SERIF],
  ["Benetti Grotesk", "'Benetti Grotesk', 'Manrope', sans-serif"],
  ["Manrope", SANS],
  ["Satoshi", "'Satoshi', 'Manrope', sans-serif"],
  ["Clash Display", "'Clash Display', 'Manrope', sans-serif"],
  ["Clash Grotesk", "'Clash Grotesk', 'Manrope', sans-serif"],
  ["Zodiak", "'Zodiak', Georgia, serif"],
  ["Neue Haas Grotesk", "'Neue Haas Grotesk Text Pro', 'Manrope', sans-serif"],
  ["Metropolis", "'Metropolis', 'Manrope', sans-serif"],
  ["Poppins", "'Poppins', 'Manrope', sans-serif"],
];

let n = 0;

/* ---------- Proyectos guardados (boceto local) ----------
   Mientras el constructor vive en localhost, cada estrategia se guarda en el navegador (localStorage):
   al recargar se abre donde te quedaste y en «Mi portafolio» está el historial.
   TODO backend: pasar esto a Supabase (page_drafts) cuando se suba a Lovable. */
type HojaGuardada = { uid: string; sId: string; t: string; x: string; transicion: Transicion; marcas?: string[]; campos?: Record<string, string>; colores?: ColoresHoja };
type DatosProyecto = {
  paso: string; nombre: string; descripcion: string; nichos: string[];
  medio: "telefono" | "correo" | "ambos"; telefono: string; correo: string; redes: { id: number; canal: string; valor: string }[];
  tipografia: string; coloresMarca: string[]; testimonios: { id: number; nombre: string; texto: string }[];
  hojas: HojaGuardada[]; sel: number; color: string; fuente: string; smooth: boolean;
};
type Proyecto = { id: string; creado: number; actualizado: number; datos: DatosProyecto };
const ALMACEN = "miiles.constructor.proyectos.v1";
const leerAlmacen = (): { proyectos: Proyecto[]; ultimo?: string } => {
  try { const v = JSON.parse(localStorage.getItem(ALMACEN) ?? ""); return { proyectos: Array.isArray(v.proyectos) ? v.proyectos : [], ultimo: v.ultimo }; }
  catch { return { proyectos: [] }; }
};
const escribirAlmacen = (v: { proyectos: Proyecto[]; ultimo?: string }) => { try { localStorage.setItem(ALMACEN, JSON.stringify(v)); } catch { /* sin espacio: se ignora en el boceto */ } };
const guardarHoja = (h: Hoja): HojaGuardada => ({ uid: h.uid, sId: h.s.id, t: h.t, x: h.x, transicion: h.transicion, marcas: h.marcas, campos: h.campos, colores: h.colores });
const NOMBRES_PASO: Record<string, string> = { intro: "Introducción", descripcion: "Descripción", nichos: "Nichos", contacto: "Contacto", redes: "Redes", tipografia: "Tipografía", color: "Color", testimonios: "Testimonios", plantilla: "Elegir plantilla", constructor: "Constructor" };
const haceCuanto = (ms: number) => {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return "Hace un momento";
  if (min < 60) return `Hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `Hace ${h} h`;
  return new Date(ms).toLocaleDateString("es", { day: "numeric", month: "short" });
};
const nueva = (s: Seccion, transicion: Transicion = TRANSICION_ORIGINAL[s.id] ?? "normal"): Hoja => ({ uid: `h${++n}`, s, t: s.titulo, x: s.texto, transicion });
const porId = (id: string) => CATALOGO.find((s) => s.id === id)!;
const inicial = () => [nueva(porId("v26-0")), nueva(porId("v26-1"), "encima"), nueva(porId("v21-3")), nueva(porId("v26-3")), nueva(porId("v26-4"), "encima"), nueva(porId("v26-5")), nueva(porId("v21-7"), "encima")];

function useFuentes() {
  useEffect(() => {
    const links = [
      "https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Syne:wght@500;700&family=Manrope:wght@400;500;600&display=swap",
      "https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700&display=swap",
    ].map((href) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); return l; });
    return () => links.forEach((l) => l.remove());
  }, []);
}

/** Pinta una sección con el color y la tipografía de la página (cqw = escala con el ancho de su caja). */
function Bloque({ h, color, fuente, movil }: { h: Hoja; color: string; fuente: string; movil: boolean }) {
  const m = useContext(MarcaCtx) ?? undefined;
  const caja = useRef<HTMLDivElement>(null);
  // Tipografía por nivel: cada texto se marca (h1/h2/h3/p por etiqueta o tamaño) y toma la fuente de su nivel.
  useEffect(() => {
    const el = caja.current;
    const f = m?.fuentes;
    if (!el || !f || !Object.values(f).some(Boolean)) return;
    marcarNiveles(el);
    el.querySelectorAll<HTMLElement>("[data-miiles-nivel]").forEach((x) => {
      const fam = f[x.getAttribute("data-miiles-nivel") as Nivel];
      if (fam) x.style.fontFamily = fam;
    });
  });
  return <div ref={caja} style={{ containerType: "inline-size", ...(fondoCss(h.colores) ? { background: fondoCss(h.colores) } : {}) }}>{h.s.render({ c: color, f: m?.fuentes?.h1 || fuente || h.s.fuente, t: h.t, x: h.x, movil, marcas: h.marcas, m, campos: h.campos })}</div>;
}

/**
 * modo "app": el constructor dentro de miiles.app (ruta /constructor). Entra directo a elegir plantilla
 * (desde «Crea una página») o directo al lienzo con una plantilla (desde Estudio → Personalizar, ?plantilla=26).
 * Sin tutorial ni pasos de perfil: la marca (colores y tipografía) se define en el panel Marca.
 * modo "boceto": el flujo completo de /constructor-demo.
 */
export default function ConstructorDemo({ modo = "boceto" }: { modo?: "boceto" | "app" }) {
  const app = modo === "app";
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useFuentes();
  const [paso, setPaso] = useState<"inicio" | "intro" | "descripcion" | "nichos" | "contacto" | "redes" | "tipografia" | "color" | "testimonios" | "plantilla" | "constructor">("inicio");
  // En teléfono no se entra: el constructor pide pantalla de computadora o tableta.
  const [esMovil, setEsMovil] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const alCambiar = () => setEsMovil(mq.matches);
    mq.addEventListener("change", alCambiar);
    window.addEventListener("resize", alCambiar);
    return () => { mq.removeEventListener("change", alCambiar); window.removeEventListener("resize", alCambiar); };
  }, []);
  const [abanico, setAbanico] = useState(false);
  // Introducción: paso activo; la imagen de la derecha cambia sola y se reinicia al elegir uno.
  const [introActivo, setIntroActivo] = useState(0);
  // Campos que cada sección real puede editar de verdad (los reporta la plantilla al cargar).
  const [disp, setDisp] = useState<Record<string, string[]>>({});
  // Botones reales de cada sección (los marca PlantillaViva dentro del iframe), para el panel Editar.
  const [botones, setBotones] = useState<Record<string, BotonSeccion[]>>({});
  // Lo que tiene cada sección (fondo sólido o degradado, texto, acento): arma las filas del panel de colores.
  const [analisis, setAnalisis] = useState<Record<string, AnalisisSeccion>>({});
  // Selector de color libre del editor de la sección: cualquier color, aunque no sea de la marca.
  const [selectorLibre, setSelectorLibre] = useState<{ valor: string; poner: (v: string) => void } | null>(null);
  // Parada elegida en el editor de degradado (la que cambia de color o se quita con Borrar).
  const [paradaSel, setParadaSel] = useState(0);
  // Arrastrar colores de la marca para cambiar su prioridad (el primero es el principal).
  const [arrastraColor, setArrastraColor] = useState<number | null>(null);
  const [sobreColor, setSobreColor] = useState<number | null>(null);
  // «Agregar otros colores»: abre la paleta con variantes de cada color.
  const [masColores, setMasColores] = useState(false);
  useEffect(() => {
    if (paso !== "intro") return;
    const t = setTimeout(() => setIntroActivo((v) => (v + 1) % 3), 3600);
    return () => clearTimeout(t);
  }, [paso, introActivo]);
  const [dir, setDir] = useState(1);
  const ordenPasos = ["inicio", "descripcion", "nichos", "contacto", "redes", "tipografia", "color", "testimonios", "plantilla", "constructor"];
  useEffect(() => {
    if (ordenPasos.indexOf(paso) >= ordenPasos.indexOf("tipografia")) cargarFuentesGoogle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);
  const irPaso = (destino: typeof paso) => {
    setDir(ordenPasos.indexOf(destino) >= ordenPasos.indexOf(paso) ? 1 : -1);
    setPaso(destino);
  };
  // TODO backend: las respuestas de los pasos viven solo en memoria y se pierden al recargar.
  // Falta guardarlas en el perfil y en la estrategia. Ver docs/pendientes-backend.md.
  const [descripcion, setDescripcion] = useState(BIO_DEMO);
  const [nichos, setNichos] = useState<string[]>(["Moda", "Skincare", "UGC"]);
  const [nuevoNicho, setNuevoNicho] = useState("");
  const agregarNicho = () => {
    const n = nuevoNicho.trim();
    if (!n) return;
    setNichos((v) => (v.some((x) => x.toLowerCase() === n.toLowerCase()) ? v : [...v, n]));
    setNuevoNicho("");
  };
  const [testimonios, setTestimonios] = useState<{ id: number; nombre: string; texto: string }[]>([
    { id: 1, nombre: "María Fernanda", texto: "Laura entendió la marca en la primera llamada. Los videos subieron las ventas del mes." },
  ]);
  const [tipografia, setTipografia] = useState(SANS);
  const [catFuente, setCatFuente] = useState("todas");
  const [buscaFuente, setBuscaFuente] = useState("");
  const [buscando, setBuscando] = useState(false);
  // Colores de la marca: el primero es el principal; se pueden ir sumando y quitando.
  const [coloresMarca, setColoresMarca] = useState<string[]>(["#4059F1", "#F0E241"]);
  const [colorEditando, setColorEditando] = useState<number | null>(null);
  // Tope de 5 colores: más de eso dispersa la marca. Si intentan otro, sale el aviso unos segundos.
  const MAX_COLORES = 5;
  const [avisoColores, setAvisoColores] = useState(false);
  useEffect(() => {
    if (!avisoColores) return;
    const t = setTimeout(() => setAvisoColores(false), 5000);
    return () => clearTimeout(t);
  }, [avisoColores]);
  const colorMarca = coloresMarca[0] ?? "#4059F1";
  const ciclo = useCicloColores(coloresMarca);
  // Al continuar con el color: todo se va, la vista previa viaja al centro y luego a su lugar en la galería.
  const [viajeMarca, setViajeMarca] = useState(false);
  const [pickerAbierto, setPickerAbierto] = useState(false);
  const [galeria, setGaleria] = useState(false);
  const [plantillaAbierta, setPlantillaAbierta] = useState<string | null>(null);
  // Menú de una página en el panel Páginas: agregarla al final o reemplazar todo con ella.
  const [paginaMenu, setPaginaMenu] = useState<string | null>(null);
  useEffect(() => {
    if (!paginaMenu) return;
    const cerrar = () => setPaginaMenu(null);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("click", cerrar);
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("click", cerrar); window.removeEventListener("keydown", tecla); };
  }, [paginaMenu]);
  const [pickerPagina, setPickerPagina] = useState(false);
  const [medio, setMedio] = useState<"telefono" | "correo" | "ambos">("telefono");
  const [telefono, setTelefono] = useState("+34 600 000 000");
  const [correo, setCorreo] = useState("manuel@miiles.app");
  // Lo que se copia de una sección para pegarlo en Claude, ChatGPT o Gemini: qué sección es, su código de origen y tu marca.
  const promptSeccion = (h: Hoja) => {
    const viva = vivaDe(h.s.id);
    const origen = viva ? `https://wearemiiles.com/${viva.carpeta}/ (sección: ${viva.selector})` : "sección de Miiles";
    const lineaColores = coloresEnTexto(h.colores, botones[h.s.id] ?? []);
    return [
      PASOS_SECCION,
      `Quiero esta sección en mi página: «${h.s.nombre}» (${CATEGORIA[h.s.tipo]}, plantilla ${h.s.plantilla}).`,
      `Código de referencia: ${origen}.`,
      `Mis colores (en orden de importancia): ${coloresMarca.join(", ")}.`,
      "Los objetos de la sección (ilustraciones, gráficas, íconos, etiquetas y figuras) también van con mis colores, no con los de la plantilla.",
      lineaColores,
      `Mi tipografía: títulos ${nombreFuente(fuentesNivel.h1 || fuente || tipografia) ?? "la de la plantilla"}, subtítulos ${nombreFuente(fuentesNivel.h2 || fuente || tipografia) ?? "la de la plantilla"}, descripciones ${nombreFuente(fuentesNivel.p || fuente || tipografia) ?? "la de la plantilla"}, botones ${nombreFuente(fuentesNivel.boton || fuente || tipografia) ?? "la de la plantilla"}.`,
      `Transición de entrada: ${h.transicion === "encima" ? "superponer (la sección anterior queda fija y esta sube por encima)" : h.transicion === "desvanecer" ? "desvanecer (la sección anterior se desvanece y aparece esta)" : h.transicion === "revelar" ? "revelar (esta sección queda fija en pantalla, como parallax fijo, mientras la anterior sube y la descubre; la siguiente sube por encima)" : "ninguna (scroll normal)"}.`,
      "En celular va sin transición de entrada (scroll normal): la transición solo corre en pantallas de 768 px o más.",
      "Sin loader ni pantalla de carga: si la plantilla trae uno, no lo copies.",
      "Hazla igual de bien que el original (mismo diseño y animaciones), adaptada a mis colores y tipografía, con mis textos y fotos, y que se vea bien en celular.",
      "Abajo va el código de la sección, con las partes a personalizar marcadas con EDITAR.",
    ].filter(Boolean).join("\n\n");
  };
  const contactoTexto = medio === "telefono" ? telefono : medio === "correo" ? correo : [telefono, correo].filter((v) => v.trim()).join(" · ");
  const [redes, setRedes] = useState<{ id: number; canal: string; valor: string }[]>([
    { id: 1, canal: "Instagram", valor: "miiles.studio" },
    { id: 2, canal: "TikTok", valor: "" },
    { id: 3, canal: "Twitter / X", valor: "" },
    { id: 4, canal: "YouTube", valor: "" },
  ]);
  const [hojas, setHojas] = useState<Hoja[]>(inicial);
  const [sel, setSel] = useState(0);
  const [editando, setEditando] = useState(false);
  // El panel de secciones/plantillas/texto/marca empieza cerrado; se abre al tocar el riel.
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [marcaSub, setMarcaSub] = useState<"colores" | "tipografia">("colores");
  const [seccionCopiada, setSeccionCopiada] = useState(false);
  const [copiaAbierta, setCopiaAbierta] = useState(false);
  // Recargar solo la sección actual: cambia la key del iframe/bloque y se vuelve a montar.
  const [recargas, setRecargas] = useState<Record<string, number>>({});
  const [codigoSeccion, setCodigoSeccion] = useState("");
  /**
   * Código de la sección: primero el HTML original del archivo de la plantilla (limpio, sin lo que agregan las animaciones);
   * si la plantilla arma su contenido con JS, el HTML vivo del lienzo; si es de Miiles, el prompt.
   */
  const codigoDe = async (h: Hoja) => {
    const viva = vivaDe(h.s.id);
    if (viva) {
      // Botones reales: los marca PlantillaViva en el iframe de esta sección; aquí se copian sus marcas y nombres.
      const k = hojas.findIndex((x) => x.uid === h.uid);
      const liveDoc = (document.querySelector(`[data-hoja="${k}"] iframe[title='Sección de la plantilla']`) as HTMLIFrameElement | null)?.contentDocument;
      const liveSec = liveDoc?.querySelector(viva.selector) ?? null;
      const nombres: Record<string, string> = {};
      const marcas = new Map<number, string>();
      if (liveDoc && liveSec) {
        botonesDe(liveDoc, viva.selector).forEach((x) => { nombres[String(x.i)] = x.nombre; });
        [...liveSec.querySelectorAll(SEL_BOTON)].forEach((e2, idx) => { const m = e2.getAttribute("data-miiles-boton"); if (m !== null) marcas.set(idx, m); });
      }
      const marcar = (el: Element) => [...el.querySelectorAll(SEL_BOTON)].forEach((e2, idx) => { const m = marcas.get(idx); if (m !== undefined) e2.setAttribute("data-miiles-boton", m); });
      const css = cssColores(viva.carpeta, viva.selector, h.colores);
      const estilo = css ? `<style>\n${css.trim()}\n</style>\n` : "";
      try {
        const html = await (await fetch(`/constructor-demo/plantillas/${viva.carpeta}/index.html`)).text();
        const original = new DOMParser().parseFromString(html, "text/html").querySelector(viva.selector);
        if (original && (original.textContent ?? "").trim().length > 20) {
          marcar(original);
          ponerComentariosEditar(original, nombres);
          return estilo + original.outerHTML;
        }
      } catch { /* sigue con el vivo */ }
      if (liveSec) {
        // Sin envoltorios ni estilos que agregan las animaciones (GSAP) al vuelo.
        const base = liveSec.classList.contains("pin-spacer") && liveSec.firstElementChild ? liveSec.firstElementChild : liveSec;
        const copia = base.cloneNode(true) as Element;
        copia.querySelectorAll("[data-miiles-nivel]").forEach((x) => x.removeAttribute("data-miiles-nivel"));
        [copia, ...Array.from(copia.querySelectorAll("[style]"))].forEach((x) => {
          const st = x.getAttribute("style") ?? "";
          if (/translate|matrix|will-change|inset:|grid-area|place-self|flex-shrink/.test(st)) x.removeAttribute("style");
        });
        marcar(copia);
        ponerComentariosEditar(copia, nombres);
        return estilo + copia.outerHTML.replace(/\s+\n/g, "\n");
      }
    }
    return promptSeccion(h);
  };
  // Demostración de la transición elegida: se reproduce sobre el lienzo y luego se quita sola.
  const [demo, setDemo] = useState<{ tipo: Transicion; n: number } | null>(null);
  useEffect(() => {
    if (!demo) return;
    const t = setTimeout(() => setDemo(null), 3200);
    return () => clearTimeout(t);
  }, [demo]);
  // Tipografía por nivel (vacío = la general). nivelFuente = a qué nivel se le cambia la letra en el panel.
  const [fuentesNivel, setFuentesNivel] = useState<Record<Nivel, string>>({ h1: "", h2: "", h3: "", p: "", boton: "" });
  const [nivelFuente, setNivelFuente] = useState<Nivel>("h1");
  const [riel, setRiel] = useState("secciones");
  const [filtro, setFiltro] = useState<Tipo | "Todas">("Todas");
  const [plantilla, setPlantilla] = useState("Todas");
  const [buscar, setBuscar] = useState("");
  const [nombre, setNombre] = useState("Mi portafolio");
  const [armando, setArmando] = useState<{ nombre: string; secciones: Seccion[] } | null>(null);
  const [smooth, setSmooth] = useState(true);
  const [fuente, setFuente] = useState("");
  const marcaElegida = useMemo<Marca>(
    () => ({ fuentes: Object.fromEntries(NIVELES_ID.map((n) => [n, fuentesNivel[n] || fuente || ""])) as Record<Nivel, string>, colores: coloresMarca, nichos, medio, telefono, correo, redes: redes.filter((r) => r.valor.trim()).map((r) => ({ canal: r.canal, valor: r.valor })) }),
    [coloresMarca, nichos, medio, telefono, correo, redes, fuentesNivel, fuente],
  );
  const [color, setColor] = useState(COLORES[0]);
  const [estilos, setEstilos] = useState<Record<NivelTexto, { fuente: string; tamano: number; peso: number }>>({
    h1: { fuente: "", tamano: 64, peso: 500 },
    h2: { fuente: "", tamano: 32, peso: 500 },
    p: { fuente: "", tamano: 18, peso: 400 },
    etiqueta: { fuente: "", tamano: 12, peso: 500 },
  });
  const [vista, setVista] = useState<"compu" | "celular">("compu");

  /**
   * Historial para deshacer / rehacer. Básico y ligero: vive solo en memoria (se pierde al cerrar o recargar),
   * guarda como máximo 50 pasos y cada paso solo apunta a los datos que ya existen (las hojas no se copian).
   * Cambios seguidos en menos de 0.7 s (escribir, mover el selector de color) cuentan como un solo paso.
   */
  type Foto = { hojas: Hoja[]; coloresMarca: string[]; color: string; fuente: string; fuentesNivel: Record<Nivel, string>; smooth: boolean };
  const MAX_PASOS = 50;
  const pasado = useRef<Foto[]>([]);
  const futuro = useRef<Foto[]>([]);
  const ultimaFoto = useRef<Foto | null>(null);
  const restaurando = useRef(false);
  const ultimoCambio = useRef(0);
  const [, setVersionHist] = useState(0);
  const foto = useMemo<Foto>(() => ({ hojas, coloresMarca, color, fuente, fuentesNivel, smooth }), [hojas, coloresMarca, color, fuente, fuentesNivel, smooth]);
  useEffect(() => {
    const antes = ultimaFoto.current;
    ultimaFoto.current = foto;
    if (restaurando.current) { restaurando.current = false; return; }
    if (!antes) return;
    const ahora = Date.now();
    if (ahora - ultimoCambio.current > 700) {
      pasado.current.push(antes);
      if (pasado.current.length > MAX_PASOS) pasado.current.shift();
    }
    ultimoCambio.current = ahora;
    futuro.current = [];
    setVersionHist((n) => n + 1);
  }, [foto]);
  // Al entrar al lienzo (plantilla nueva, en blanco o desde Estudio) el historial empieza limpio.
  useEffect(() => { pasado.current = []; futuro.current = []; ultimoCambio.current = 0; setVersionHist((n) => n + 1); }, [paso]);
  const ponerFoto = (f: Foto) => {
    restaurando.current = true;
    ultimoCambio.current = 0;
    setHojas(f.hojas); setColoresMarca(f.coloresMarca); setColor(f.color); setFuente(f.fuente); setFuentesNivel(f.fuentesNivel); setSmooth(f.smooth);
    setSel((v) => Math.max(0, Math.min(v, f.hojas.length - 1)));
    setVersionHist((n) => n + 1);
  };
  const deshacer = () => { const f = pasado.current.pop(); if (!f || !ultimaFoto.current) return; futuro.current.push(ultimaFoto.current); ponerFoto(f); };
  const rehacer = () => { const f = futuro.current.pop(); if (!f || !ultimaFoto.current) return; pasado.current.push(ultimaFoto.current); ponerFoto(f); };
  // Atajos: ⌘Z / Ctrl+Z deshace; ⇧⌘Z o Ctrl+Y rehace. Dentro de un campo de texto se deja el deshacer del navegador.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); deshacer(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); rehacer(); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });
  const [preview, setPreview] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [agente, setAgente] = useState<"claude" | "chatgpt" | "gemini" | null>(null);
  const [promptCopiado, setPromptCopiado] = useState(false);
  const lienzo = useRef<HTMLDivElement>(null);
  const arrastra = useRef<number | null>(null);
  // Posición del mouse sobre el dock de hojas (Infinity = fuera).
  const ratonDock = useMotionValue(Infinity);
  // Índice de hojas: menú de tres puntos (estilo Canva), copiar/pegar y línea que marca dónde cae la hoja al arrastrar.
  const [arrastrando, setArrastrando] = useState<number | null>(null);
  const [destino, setDestino] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ i: number; x: number; y: number } | null>(null);
  const [copiada, setCopiada] = useState<Hoja | null>(null);

  // Proyectos guardados: el que está abierto y el historial.
  const [proyectos, setProyectos] = useState<Proyecto[]>(() => leerAlmacen().proyectos);
  const [proyectoId, setProyectoId] = useState<string | null>(null);
  const restaurado = useRef(false);
  const aplicarDatos = (d: Partial<DatosProyecto>) => {
    if (d.nombre !== undefined) setNombre(d.nombre);
    if (d.descripcion !== undefined) setDescripcion(d.descripcion);
    if (d.nichos) setNichos(d.nichos);
    if (d.medio) setMedio(d.medio);
    if (d.telefono !== undefined) setTelefono(d.telefono);
    if (d.correo !== undefined) setCorreo(d.correo);
    if (d.redes) setRedes(d.redes);
    if (d.tipografia !== undefined) setTipografia(d.tipografia);
    if (d.coloresMarca?.length) setColoresMarca(d.coloresMarca);
    if (d.testimonios) setTestimonios(d.testimonios);
    if (d.hojas) {
      const hs = d.hojas.map((h) => { const sec = CATALOGO.find((x) => x.id === h.sId); return sec ? { uid: h.uid, s: sec, t: h.t, x: h.x, transicion: h.transicion, marcas: h.marcas, campos: h.campos, colores: h.colores } as Hoja : null; }).filter(Boolean) as Hoja[];
      // Que las hojas nuevas no repitan el número de una guardada.
      n = Math.max(n, ...hs.map((h) => Number(h.uid.replace(/\D/g, "")) || 0));
      setHojas(hs);
    }
    if (d.sel !== undefined) setSel(d.sel);
    if (d.color !== undefined) setColor(d.color);
    if (d.fuente !== undefined) setFuente(d.fuente);
    if (d.smooth !== undefined) setSmooth(d.smooth);
    if (d.paso) setPaso(d.paso as typeof paso);
  };
  // Al cargar la página: abre el último proyecto donde lo dejaste (sin repetir el tutorial).
  useEffect(() => {
    if (app) {
      // Estudio → Personalizar: ?plantilla=26 abre el lienzo con las secciones de esa plantilla.
      const num = params.get("plantilla");
      const secs = num ? CATALOGO.filter((x) => x.id.startsWith(`v${num}-`)) : [];
      if (secs.length) { setHojas(secs.map((x) => nueva(x))); setSel(0); setPaso("constructor"); }
      else { setHojas([]); setPaso("plantilla"); }
      return; // en la app no se usa el guardado local del boceto
    }
    const alm = leerAlmacen();
    const ult = alm.proyectos.find((x) => x.id === alm.ultimo);
    if (ult) { aplicarDatos(ult.datos); setProyectoId(ult.id); }
    restaurado.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Guardado automático (medio segundo después del último cambio). En «Mi portafolio» no se guarda el paso.
  useEffect(() => {
    if (!restaurado.current || !proyectoId || paso === "inicio") return;
    const t = setTimeout(() => {
      const alm = leerAlmacen();
      const datos: DatosProyecto = { paso, nombre, descripcion, nichos, medio, telefono, correo, redes, tipografia, coloresMarca, testimonios, hojas: hojas.map(guardarHoja), sel, color, fuente, smooth };
      const prev = alm.proyectos.find((x) => x.id === proyectoId);
      const nuevo: Proyecto = { id: proyectoId, creado: prev?.creado ?? Date.now(), actualizado: Date.now(), datos };
      const lista = [nuevo, ...alm.proyectos.filter((x) => x.id !== proyectoId)];
      escribirAlmacen({ proyectos: lista, ultimo: proyectoId });
      setProyectos(lista);
    }, 500);
    return () => clearTimeout(t);
  }, [proyectoId, paso, nombre, descripcion, nichos, medio, telefono, correo, redes, tipografia, coloresMarca, testimonios, hojas, sel, color, fuente, smooth]);
  const nuevoProyecto = () => {
    const id = `p${Date.now()}`;
    aplicarDatos({
      nombre: "Mi portafolio", descripcion: BIO_DEMO, nichos: ["Moda", "Skincare", "UGC"], medio: "telefono", telefono: "+34 600 000 000", correo: "manuel@miiles.app",
      redes: [{ id: 1, canal: "Instagram", valor: "miiles.studio" }, { id: 2, canal: "TikTok", valor: "" }, { id: 3, canal: "Twitter / X", valor: "" }, { id: 4, canal: "YouTube", valor: "" }],
      tipografia: SANS, coloresMarca: ["#4059F1", "#F0E241"], testimonios: [{ id: 1, nombre: "María Fernanda", texto: "Laura entendió la marca en la primera llamada. Los videos subieron las ventas del mes." }],
      hojas: [], sel: 0, color: COLORES[0], fuente: "", smooth: true,
    });
    setProyectoId(id);
    irPaso("intro");
  };
  const abrirProyecto = (pr: Proyecto) => { aplicarDatos(pr.datos); setProyectoId(pr.id); escribirAlmacen({ ...leerAlmacen(), ultimo: pr.id }); };
  const borrarProyecto = (pr: Proyecto) => {
    if (!window.confirm(`¿Borrar «${pr.datos.nombre}»? Se quita de este navegador y no se puede recuperar.`)) return;
    const alm = leerAlmacen();
    const lista = alm.proyectos.filter((x) => x.id !== pr.id);
    escribirAlmacen({ proyectos: lista, ultimo: alm.ultimo === pr.id ? undefined : alm.ultimo });
    setProyectos(lista);
    if (proyectoId === pr.id) setProyectoId(null);
  };
  useEffect(() => {
    if (!menu) return;
    const cerrar = () => setMenu(null);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("click", cerrar);
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("click", cerrar); window.removeEventListener("keydown", tecla); };
  }, [menu]);
  const actual = hojas[sel];
  useEffect(() => setParadaSel(0), [sel]);
  // Con el panel de copiar abierto, al cambiar de sección (scroll o dock) se carga el código de la nueva.
  useEffect(() => {
    if (!copiaAbierta || !actual) return;
    let vivo = true;
    setCodigoSeccion("Cargando código…");
    codigoDe(actual).then((c) => { if (vivo) setCodigoSeccion(c); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actual?.uid]);
  const movil = vista === "celular";

  const lista = useMemo(() => CATALOGO.filter((c) => (filtro === "Todas" || c.tipo === filtro) && (plantilla === "Todas" || c.plantilla === plantilla) &&
    (!buscar || `${c.nombre} ${c.tipo} ${c.plantilla}`.toLowerCase().includes(buscar.toLowerCase()))), [filtro, buscar, plantilla]);

  // La vista previa muestra la página completa. Tocar una hoja del dock lleva a su sección (scroll suave);
  // al hacer scroll, la hoja del dock sigue a la sección que está en pantalla.
  const scrollPagina = useRef<HTMLDivElement>(null);
  const irPendiente = useRef<number | null>(null);
  const scrollManual = useRef(0);
  const ir = (i: number) => { setSel(i); irPendiente.current = i; };
  const hayLienzo = !!hojas.length && paso === "constructor";
  // Rueda que viene de adentro de una sección: la toma el lienzo (con su smooth scroll si está prendido).
  const rueda = (dy: number) => {
    const el = scrollPagina.current;
    if (!el) return;
    const ev = new WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    if (!ev.defaultPrevented) el.scrollTop += dy;
  };
  // Carga optimizada: cada sección carga su plantilla cuando está a 1.5 pantallas o menos, y ya no se descarga.
  const [cargadas, setCargadas] = useState<Set<string>>(new Set());
  useEffect(() => {
    const caja = scrollPagina.current;
    if (!caja) return;
    const io = new IntersectionObserver((es) => {
      const nuevos = es.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.uid).filter(Boolean) as string[];
      if (nuevos.length) setCargadas((v) => (nuevos.every((u) => v.has(u)) ? v : new Set([...v, ...nuevos])));
    }, { root: caja, rootMargin: "150% 0px" });
    caja.querySelectorAll("[data-hoja]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [hojas, hayLienzo, movil]);
  // Alto del lienzo que hace scroll: cada sección de plantilla lo usa como su ventana.
  const [altoVista, setAltoVista] = useState(0);
  useEffect(() => {
    const el = scrollPagina.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAltoVista(el.clientHeight));
    ro.observe(el);
    setAltoVista(el.clientHeight);
    return () => ro.disconnect();
  }, [hayLienzo]);
  useEffect(() => {
    const el = scrollPagina.current;
    if (!el) return;
    transiciones();
    const ro = new ResizeObserver(() => transiciones());
    Array.from(el.children).forEach((c) => ro.observe(c));
    ro.observe(el);
    return () => ro.disconnect();
  });
  // Smooth scroll (se puede quitar desde la portada): la rueda mueve una meta y el scroll la sigue suave.
  useEffect(() => {
    const el = scrollPagina.current;
    if (!el || !smooth) return;
    let meta = el.scrollTop, raf = 0, animando = false, puesto = el.scrollTop;
    const tick = () => {
      // Si algo más movió el scroll (el dock, el teclado, la barra), se suelta y no se pelea con él.
      if (Math.abs(el.scrollTop - puesto) > 2) { animando = false; return; }
      const d = meta - el.scrollTop;
      if (Math.abs(d) < 0.5) { el.scrollTop = meta; animando = false; return; }
      el.scrollTop += d * 0.1;
      puesto = el.scrollTop;
      raf = requestAnimationFrame(tick);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!animando) meta = el.scrollTop;
      meta = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, meta + e.deltaY));
      if (!animando) { animando = true; puesto = el.scrollTop; raf = requestAnimationFrame(tick); }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { el.removeEventListener("wheel", onWheel); cancelAnimationFrame(raf); };
  }, [smooth, hayLienzo]);
  useEffect(() => {
    const i = irPendiente.current;
    const caja = scrollPagina.current;
    if (i === null || !caja) return;
    irPendiente.current = null;
    const el = caja.querySelector<HTMLElement>(`[data-hoja="${i}"]`);
    if (!el) return;
    scrollManual.current = Date.now() + 900;
    caja.scrollTo({ top: el.offsetTop, behavior: "smooth" });
  });
  // Transiciones en la vista previa: «encima» deja fija la sección anterior (sticky) y esta sube encima;
  // «desvanecer» aparece con opacidad según cuánto ha entrado en pantalla.
  const transiciones = () => {
    const caja = scrollPagina.current;
    if (!caja) return;
    // Cada sección de plantilla es una ventana a la página original (reglas en src/lib/REGLAS-SECCIONES.md).
    caja.querySelectorAll<HTMLElement>("[data-hoja]").forEach((el) => colocarVentana(caja, el, el.hasAttribute("data-revela")));
    caja.querySelectorAll<HTMLElement>("[data-fijo]").forEach((el) => { el.style.top = `${Math.min(0, caja.clientHeight - el.offsetHeight)}px`; });
    // «Se revela»: el contenido se queda quieto en pantalla mientras su sección pasa (parallax fijo).
    caja.querySelectorAll<HTMLElement>("[data-revela]").forEach((el) => {
      const dentro = el.firstElementChild as HTMLElement | null;
      if (!dentro) return;
      // Las de plantilla ya lo hacen con su ventana (y se quita lo que se haya puesto antes de que existiera).
      if (el.querySelector("[data-ventana]")) { dentro.style.transform = ""; return; }
      const y = Math.max(-el.offsetHeight, Math.min(el.offsetHeight, caja.scrollTop - el.offsetTop));
      dentro.style.transform = `translateY(${y}px)`;
    });
    caja.querySelectorAll<HTMLElement>("[data-fade]").forEach((el) => {
      const dentro = caja.scrollTop + caja.clientHeight - el.offsetTop;
      el.style.opacity = String(Math.max(0, Math.min(1, dentro / (caja.clientHeight * 0.6))));
    });
  };
  const alScroll = () => {
    transiciones();
    const caja = scrollPagina.current;
    if (!caja || Date.now() < scrollManual.current) return;
    const linea = caja.scrollTop + caja.clientHeight * 0.35;
    let i = 0;
    caja.querySelectorAll<HTMLElement>("[data-hoja]").forEach((el) => { if (el.offsetTop <= linea) i = Number(el.dataset.hoja); });
    setSel((v) => (v === i ? v : i));
  };
  const agregar = (c: Seccion) => { const i = Math.min(sel + 1, hojas.length); setHojas((h) => [...h.slice(0, i), nueva(c), ...h.slice(i)]); ir(i); };
  const quitar = (i: number) => { setHojas((h) => h.filter((_, k) => k !== i)); setSel((v) => Math.max(0, Math.min(v, hojas.length - 2))); };
  const duplicar = (i: number) => { setHojas((h) => [...h.slice(0, i + 1), { ...h[i], uid: `h${++n}` }, ...h.slice(i + 1)]); ir(i + 1); };
  const mover = (de: number, a: number) => { if (a < 0 || a >= hojas.length || de === a) return; setHojas((h) => { const c = [...h]; const [x] = c.splice(de, 1); c.splice(a, 0, x); return c; }); ir(a); };
  // Soltar en una posición de inserción (0 a hojas.length): la línea del índice marca ese hueco.
  const moverA = (de: number, ins: number) => mover(de, ins > de ? ins - 1 : ins);
  const pegar = (i: number) => { if (!copiada) return; setHojas((h) => [...h.slice(0, i + 1), { ...copiada, uid: `h${++n}` }, ...h.slice(i + 1)]); ir(i + 1); };
  const editar = (patch: Partial<Hoja>) => setHojas((h) => h.map((x, k) => (k === sel ? { ...x, ...patch } : x)));
  const abrirEditor = (i: number) => {
    ir(i);
    // Las marcas ya no traen logos de ejemplo: entran ocho espacios para escribir tus clientes.
    if (hojas[i].s.tipo === "Marcas" && !hojas[i].marcas) setHojas((h) => h.map((x, k) => (k === i ? { ...x, marcas: Array(8).fill("") } : x)));
    setEditando(true);
  };

  // Publicar: el zip lleva todo lo que se editó en el flujo y en la página, para que el agente lo termine.
  // TODO backend: hoy el zip se arma en el navegador; lo ideal es que lo genere Miiles y lo guarde en el perfil.
  const datosExport = () => ({
    portafolio: {
      nombre,
      perfil: {
        descripcion,
        nichos,
        medio,
        contacto: medio === "ambos" ? { telefono, correo } : medio === "telefono" ? telefono : correo,
        redes: redes.filter((r) => r.valor.trim()).map((r) => ({ canal: r.canal, usuario: r.valor })),
      },
      marca: {
        color,
        colores: coloresMarca.map((hex, k) => ({ nombre: nombreColor(hex), hex, uso: k === 0 ? "principal" : "secundario" })),
        tipografia: nombreFuente(fuente) ?? "De cada plantilla",
        tipografia_por_nivel: Object.fromEntries(NIVELES_ID.map((n) => [n, nombreFuente(fuentesNivel[n] || fuente) ?? "De cada plantilla"])),
        tipografia_google: FUENTES_GOOGLE.some((f) => f[1] === fuente),
        estilos,
      },
      pagina: {
        smoothScroll: smooth,
        secciones: hojas.map((h) => ({
          seccion: h.s.id,
          categoria: CATEGORIA[h.s.tipo],
          plantilla: h.s.plantilla,
          // Dónde está el código original de esta sección (página publicada + selector CSS de la sección).
          codigo_referencia: (() => { const v = vivaDe(h.s.id); return v ? { pagina: `https://wearemiiles.com/${v.carpeta}/`, selector: v.selector } : "Sección de Miiles (diseño propio, sin página de referencia)"; })(),
          titulo: h.t,
          texto: h.x || undefined,
          campos: h.campos && Object.values(h.campos).some((v) => v.trim()) ? h.campos : undefined,
          marcas: h.marcas?.filter((m) => m.trim()) ?? undefined,
          transicion: h.transicion,
          colores: h.colores && Object.values(h.colores).some(Boolean) ? h.colores : undefined,
          colores_texto: coloresEnTexto(h.colores, botones[h.s.id] ?? []) || undefined,
        })),
      },
      testimonios,
    },
    metodo: {
      queEs: "Esto es una estrategia de portafolio, no la maquetación final: define qué se muestra, con qué textos y en qué orden.",
      comoArmarla: [
        "Respeta el orden de pagina.secciones. Toma el diseño y las animaciones de cada sección de su codigo_referencia (abre la página y usa el selector).",
        "Colores: marca.colores en orden (el primero es el principal). También van en ilustraciones, gráficas, íconos y figuras, no solo en fondos y textos. Si una sección trae colores propios (colores / colores_texto), esos mandan en esa sección.",
        "Tipografía: marca.tipografia_por_nivel (h1 títulos, h2 subtítulos, h3 encabezados, p descripciones, boton botones).",
        "Transiciones: la de cada sección (transicion), solo en pantallas de 768 px o más; en celular, scroll normal. pagina.smoothScroll dice si va con scroll suave.",
        "Los textos, fotos y videos de las plantillas son de ejemplo: pregúntale a la persona qué poner (sus datos están en perfil y testimonios). No inventes datos.",
        "Sin loader ni pantalla de carga por ahora: si la plantilla trae uno (.loader, .preloader), no lo incluyas.",
        "En las secciones de clientes, busca el logotipo de cada marca por su nombre (Brandfetch, p. ej. https://brandfetch.com/sheingroup.com) y colócalo en ese espacio.",
      ],
    },
  });
  const codigoExport = JSON.stringify(datosExport(), null, 2);
  const nombreArchivo = (nombre || "miiles").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "miiles";

  const descargarZip = async () => {
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    zip.file("miiles.json", codigoExport);
    const marcasPagina = hojas.flatMap((h) => h.marcas?.filter((m) => m.trim()) ?? []);
    zip.file("LEEME.txt", [
      "Sube este zip a tu agente (Claude, ChatGPT o Gemini) con el conector de Miiles y pídele que arme y publique la página en Miiles.",
      "",
      PASOS_PAGINA,
      "",
      ...hojas.map((h, k) => { const t = coloresEnTexto(h.colores, botones[h.s.id] ?? []); return t ? `Sección ${k + 1} («${h.s.nombre}»): ${t}` : ""; }).filter(Boolean),
      ...(hojas.some((h) => h.colores && Object.values(h.colores).some(Boolean)) ? [""] : []),
      "Esto es una estrategia, no la maquetación final: el orden de las secciones y los datos de la persona mandan; los textos y fotos de las plantillas son de ejemplo.",
      "El archivo miiles.json tiene todo: perfil, nichos, contacto, redes, colores (en orden), tipografía por nivel,",
      "orden de secciones con el código de referencia de cada una (página y selector), colores por sección y testimonios.",
      "Cada sección trae su transición al hacer scroll («transicion»): normal = scroll de siempre; encima = la sección anterior se queda fija y esta sube encima; desvanecer = la anterior se desvanece y aparece esta; revelar = la sección queda fija en pantalla (parallax fijo, como una ventana: position fixed dentro de una sección con clip-path) y la anterior sube descubriéndola. Agrégalas solo en pantallas de 768 px o más; en celular, scroll normal. Por ahora no incluyas el loader (pantalla de carga) de la plantilla.",
      "",
      marcasPagina.length ? `Marcas para buscar sus logos (por ejemplo en Brandfetch): ${marcasPagina.join(", ")}.` : "",
      // Secciones animadas con scroll: el agente decide el alto de pantalla al integrarlas.
      hojas.some((h) => h.s.id.endsWith("-scroll"))
        ? "Secciones animadas con scroll: cada escena ocupa una pantalla completa (usa 100vh, o el alto que prefieras, como 100svh en celular). El contenedor mide escenas × pantallas por escena y la escena va en position: sticky; top: 0. Puedes ajustar cuántas pantallas pide cada escena para que vaya más lenta o más rápida."
        : "",
    ].filter(Boolean).join("\n"));
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nombreArchivo}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const panel = "studio-component-panel rounded-lg bg-card/95";
  if (esMovil) return (
    <div className="studio-component-workspace flex h-dvh items-center justify-center px-8 text-center text-foreground">
      <div className="max-w-[22rem]">
        <Monitor className="mx-auto h-8 w-8" strokeWidth={1.25} />
        <h1 className="mt-5 text-xl font-normal leading-snug">Ábrelo desde una computadora o tableta</h1>
        <p className="mt-3 text-sm font-light leading-relaxed text-muted-foreground">
          Esta pantalla necesita más espacio. En el teléfono no se ve bien.
        </p>
      </div>
    </div>
  );

  // Introducción: qué va a pasar antes de empezar. Tres pasos a la izquierda, imágenes al azar a la derecha.
  if (paso === "intro") return (
    <div className="studio-component-workspace relative flex h-dvh flex-col overflow-hidden text-foreground">
      <header className="relative z-10 flex h-16 shrink-0 items-center gap-4 px-6">
        <button onClick={() => irPaso("inicio")} title="Volver" aria-label="Volver" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"><ArrowLeft className="h-4 w-4" /></button>
        <span className="h-5 w-px bg-foreground/10" />
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-56 bg-transparent text-sm font-light text-muted-foreground outline-none focus:text-foreground" aria-label="Nombre del portafolio" />
      </header>
      <main className="scrollbar-hide relative z-10 flex min-h-0 flex-1 items-center overflow-y-auto px-6 py-10">
        <div className="mx-auto grid w-full max-w-[860px] items-center gap-10 lg:grid-cols-[1fr_340px]">
          <div>
            <h1 className="text-[34px] font-normal leading-[1.1]">Tres pasos para crear un buen portafolio</h1>
            <ol className="mt-8 max-w-[340px] space-y-2">
              {[
                ["Define quién eres", "Descripción, nichos y contacto."],
                ["Define cómo se ve tu marca", "Tipografía y color."],
                ["Deja que tu agente la despliegue", "Sube el zip y publica."],
              ].map(([t, d], i) => (
                <li key={t}>
                  <button onClick={() => setIntroActivo(i)} className={`flex w-full items-start gap-4 rounded-lg p-4 text-left outline-none transition-colors focus:outline-none focus-visible:outline-none ${introActivo === i ? "bg-card" : "opacity-55 hover:opacity-90"}`}>
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${introActivo === i ? "bg-black text-white" : "bg-foreground/5"}`}>{i + 1}</span>
                    <span>
                      <span className="block text-[15px]">{t}</span>
                      <span className="mt-0.5 block text-sm font-light text-muted-foreground">{d}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <button onClick={() => irPaso("descripcion")} className="mt-9 h-11 rounded-full bg-black px-6 text-sm text-white">Empezar</button>
          </div>
          {/* A la derecha: la imagen del paso activo; cambia sola cada pocos segundos o al elegir un paso */}
          <div className="w-full max-w-[340px] justify-self-center">
            <div className="relative aspect-[1000/1114]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={introActivo} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45 }} className="absolute inset-0 flex items-center justify-center">
                  {introActivo === 0 ? (
                    <>
                      <img src="/constructor/intro-quien-claro.png" alt="" draggable={false} className="h-[82%] w-[82%] object-contain dark:hidden" />
                      <img src="/constructor/intro-quien-oscuro.png" alt="" draggable={false} className="hidden h-[82%] w-[82%] object-contain dark:block" />
                    </>
                  ) : introActivo === 1 ? (
                    <img src="/constructor/intro-marca.png" alt="" draggable={false} className="h-[82%] w-[82%] object-contain" />
                  ) : (
                    <PasoAgente />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );

  // Pasos previos: revisar la descripción, los nichos y el contacto que ya tiene el perfil.
  // Después de testimonios: elegir con qué plantilla empezar (o una página en blanco).
  if (paso === "plantilla") {
    const abrir = (secciones: Seccion[]) => { setHojas(secciones.map((x) => nueva(x))); setSel(0); setEditando(false); irPaso("constructor"); };
    // Por ahora entra directo también con plantilla: el loader «Armando tu portafolio» queda oculto (LOADER_ARMANDO)
    // y se vuelve a prender en otra actualización.
    const empezar = (secciones: Seccion[], nombrePlantilla?: string) => {
      if (!LOADER_ARMANDO || !secciones.length || !nombrePlantilla) { abrir(secciones); return; }
      setArmando({ nombre: nombrePlantilla, secciones });
      setTimeout(() => { abrir(secciones); setArmando(null); }, 3200);
    };
    if (armando) {
      const portada = armando.secciones[0];
      const pasosLoader = [
        { t: "Tus colores", extra: <span className="flex gap-1">{coloresMarca.map((h, k) => <span key={k} className="h-3.5 w-3.5 rounded-full border border-solid border-black/10" style={{ background: h }} />)}</span> },
        { t: "Tu tipografía", extra: <span style={{ fontFamily: tipografia }} className="text-[15px]">{nombreFuente(tipografia) ?? "Aa"}</span> },
        { t: "Tus datos", extra: <span className="text-xs font-light text-muted-foreground">{nichos.slice(0, 3).join(" · ")}</span> },
      ];
      return (
        <div className="studio-component-workspace relative flex h-dvh flex-col items-center justify-center overflow-hidden px-6 text-foreground">
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-normal">Armando tu portafolio con {armando.nombre}</motion.p>
          <div className="relative mt-8 aspect-[4/3] w-[min(100%,440px)] overflow-hidden rounded-2xl border border-solid border-[#E5E7EB] bg-white">
            <div className="pointer-events-none absolute inset-x-0 top-0">
              {portada.img ? <img src={portada.img} alt="" className="block w-full" /> : <Bloque h={{ uid: "armando", s: portada, t: portada.titulo, x: portada.texto, transicion: "normal" }} color={colorMarca} fuente={tipografia} movil={false} />}
            </div>
            {/* Barrido: tu color principal tiñe la plantilla de izquierda a derecha. */}
            <motion.div
              className="absolute inset-0"
              style={{ background: colorMarca, mixBlendMode: "color" }}
              initial={{ clipPath: "inset(0 100% 0 0)" }}
              animate={{ clipPath: "inset(0 0% 0 0)" }}
              transition={{ duration: 1.3, delay: 0.3, ease: [0.65, 0, 0.35, 1] }}
            />
            {/* Tu tipografía aparece sobre la plantilla. */}
            <motion.span
              className="absolute bottom-4 left-5 leading-none"
              style={{ fontFamily: tipografia, color: contraste(colorMarca) === "#FFFFFF" ? "#FFFFFF" : "#111111", fontSize: 72, textShadow: "none" }}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.5 }}
            >
              Aa
            </motion.span>
          </div>
          <div className="mt-8 w-[min(100%,440px)] space-y-2">
            {pasosLoader.map((p2, k) => (
              <motion.div key={p2.t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + k * 0.75 }} className="flex items-center gap-3 rounded-lg bg-card px-4 py-3">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.9 + k * 0.75, type: "spring", stiffness: 400, damping: 22 }} className="flex h-5 w-5 items-center justify-center rounded-full bg-black text-[10px] text-white">✓</motion.span>
                <span className="text-sm">{p2.t}</span>
                <span className="ml-auto">{p2.extra}</span>
              </motion.div>
            ))}
          </div>
        </div>
      );
    }
    // Todas las plantillas de Estudio. Las que ya están partidas en secciones entran con sus secciones;
    // las demás entran como una página completa (una sola hoja) hasta que se partan.
    const opciones = [
      ...STUDIO_TEMPLATES.map((t) => {
        const num = t.slug.match(/v(\d+)$/)?.[1];
        const secs = num ? CATALOGO.filter((x) => x.id.startsWith(`v${num}-`)) : [];
        return { nombre: t.title, plantilla: t, secciones: secs.length ? secs : [paginaCompleta(t)], partida: secs.length > 0 };
      }),
      { nombre: "Miiles", plantilla: null as StudioTemplate | null, secciones: VIVOS, partida: true },
    ];
    return (
      <div className="studio-component-workspace relative flex h-dvh flex-col overflow-hidden text-foreground">
        <header className="relative z-10 flex h-16 shrink-0 items-center gap-4 px-6">
          <button onClick={() => (app ? navigate(-1) : irPaso("testimonios"))} title="Volver" aria-label="Volver" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"><ArrowLeft className="h-4 w-4" /></button>
          <span className="h-5 w-px bg-foreground/10" />
          <span className="text-sm font-light text-muted-foreground">{nombre}</span>
        </header>
        <main className="scrollbar-hide relative z-10 min-h-0 flex-1 overflow-y-auto px-6 pb-12">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-[1040px] pt-6">
            <h1 className="text-center text-[34px] font-normal leading-[1.1]">Crea una estrategia de portafolio</h1>
            <p className="mx-auto mt-3 max-w-[520px] text-center text-[15px] text-foreground/80">Crea más que un portafolio: arma la historia de tu marca. Después puedes cambiar, quitar o agregar secciones.</p>
            {/* Primera fila: empezar en blanco, sola y del mismo tamaño que una tarjeta de plantilla. */}
            <div className="mt-8 flex justify-center">
              <button onClick={() => empezar([])} className="group flex w-full flex-col text-center sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]">
                <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl border border-dashed border-[#D4D4D8] bg-card transition-colors group-hover:bg-miiles-gray-50">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-solid border-[#E5E7EB] bg-white"><Plus className="h-5 w-5" /></span>
                </div>
                <p className="mt-3 text-[15px] text-foreground">Empezar en blanco</p>
                <p className="text-xs font-light text-muted-foreground">Arma tu página sección por sección</p>
              </button>
            </div>
            {/* Separador y luego todas las plantillas. */}
            <div className="mt-10 flex items-center gap-4">
              <span className="h-px flex-1 bg-[#E5E7EB]" />
              <span className="text-sm text-foreground">O elige una plantilla para empezar</span>
              <span className="h-px flex-1 bg-[#E5E7EB]" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {opciones.map((o, k) => (
                <motion.div key={o.nombre} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(0.5, 0.04 * (k + 1)) }}>
                  <TarjetaPlantilla
                    nombre={o.nombre}
                    detalle={o.partida ? `${o.secciones.length} secciones` : "Página completa"}
                    plantilla={o.plantilla}
                    alElegir={() => empezar(o.secciones, o.nombre)}
                    respaldo={!o.plantilla ? <Bloque h={{ uid: "pl-miiles", s: o.secciones[0], t: o.secciones[0].titulo, x: o.secciones[0].texto, transicion: "normal" }} color={colorMarca} fuente={tipografia} movil={false} /> : null}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  if (paso !== "inicio" && paso !== "constructor") {
    const indice = ordenPasos.indexOf(paso) - 1;
    const anterior = (["inicio", "descripcion", "nichos", "contacto", "redes", "tipografia", "color"] as const)[indice];
    const siguiente = (["nichos", "contacto", "redes", "tipografia", "color", "testimonios", "plantilla"] as const)[indice];
    const titulos = ["Descripción", "Nichos", "Medio de contacto", "Redes sociales", "Tipografía", "Color", "Testimonios"];
    const ayudas = [
      "La tomamos de tu perfil de Miiles. Puedes cambiarla aquí.",
      "También los tomamos de tu perfil. Elige los que quieras para esta estrategia.",
      "¿Dónde te pueden escribir? Elige teléfono, correo o ambos.",
      "Agrega tus redes y los canales donde te encuentran.",
      "La tipografía dice cómo se siente tu marca antes de que alguien lea una palabra. Explora por estilo y elige una que se parezca a ti.",
      "En las primeras 20 opciones casi todos usan el mismo azul. Busca un color que te haga reconocible.",
      "Un testimonio real da más confianza que cualquier frase de venta. Si todavía no tienes, puedes omitirlo.",
    ];
    const secundarios = ["Prefiero escribir otra", "Prefiero elegir otros", "Prefiero decidirlo después", "Prefiero decidirlo después", "Prefiero decidirlo después", "Prefiero decidirlo después", "Omitir este paso"];
    const primarios = ["Continuar con esta descripción", "Continuar con estos nichos", "Continuar con este medio", "Continuar con estas redes", "Continuar con esta tipografía", "Continuar con este color", "Continuar con estos testimonios"];
    const faltaDato = indice === 0
      ? descripcion.trim().length === 0
      : indice === 1
        ? nichos.length === 0
        : indice === 2
          ? (medio === "telefono" ? telefono.trim().length === 0 : medio === "correo" ? correo.trim().length === 0 : telefono.trim().length === 0 || correo.trim().length === 0)
          : indice === 3
            ? redes.every((r) => r.valor.trim().length === 0)
            : false;

    return (
      <div className="studio-component-workspace relative flex h-dvh flex-col overflow-hidden text-foreground">
        <header className="relative z-10 flex h-16 shrink-0 items-center gap-4 px-6">
          <button onClick={() => irPaso(anterior)} title="Volver" aria-label="Volver" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"><ArrowLeft className="h-4 w-4" /></button>
          <span className="h-5 w-px bg-foreground/10" />
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-56 bg-transparent text-sm font-light text-muted-foreground outline-none focus:text-foreground" aria-label="Nombre del portafolio" />
        </header>
        <main className="scrollbar-hide relative z-10 min-h-0 flex-1 overflow-y-auto px-6">
          <div className="flex min-h-full items-center justify-center py-10">
          <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={paso}
            initial={{ opacity: 0, x: dir * 56 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -56 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`w-full ${indice === 4 || indice === 5 ? "max-w-[880px]" : "max-w-[620px]"} relative rounded-[24px] border border-[#E5E7EB] bg-card p-8 sm:p-10`}
          >
            <p className="text-xs font-light text-muted-foreground">Paso {indice + 1} de 7</p>
            {indice === 4 && (
              <div className="absolute right-8 top-8 flex items-center gap-1 sm:right-10 sm:top-10">
                <AnimatePresence initial={false}>
                  {buscando && (
                    <motion.input
                      key="busca"
                      autoFocus
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: 200, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      value={buscaFuente}
                      onChange={(e) => setBuscaFuente(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Escape") { setBuscaFuente(""); setBuscando(false); } }}
                      placeholder="Buscar tipografía"
                      aria-label="Buscar tipografía"
                      className="h-9 rounded-full border border-solid border-[#E5E7EB] bg-transparent px-4 text-sm font-light outline-none placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none"
                    />
                  )}
                </AnimatePresence>
                <button
                  onClick={() => { if (buscando) setBuscaFuente(""); setBuscando((v) => !v); }}
                  aria-label={buscando ? "Cerrar búsqueda" : "Buscar tipografía"}
                  title={buscando ? "Cerrar búsqueda" : "Buscar tipografía"}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                >
                  {buscando ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                </button>
              </div>
            )}
            <h2 className="mt-3 text-2xl font-normal leading-snug">{titulos[indice]}</h2>
            <p className="mt-2 text-sm font-light text-muted-foreground">{ayudas[indice]}</p>

            {indice === 0 && (
              <div className="mt-6">
                <Textarea
                  id="paso-descripcion"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  maxLength={200}
                  className="min-h-[130px] resize-none rounded-md border border-solid border-[#E5E7EB] bg-transparent p-4 text-[15px] font-light leading-relaxed shadow-none focus-visible:border-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <p className="mt-2 text-right text-xs font-light text-muted-foreground">{descripcion.length}/200</p>
              </div>
            )}

            {indice === 1 && (
              <div className="mt-6">
              <div className="flex flex-wrap gap-2">
                {[...NICHOS, ...nichos.filter((n) => !NICHOS.includes(n))].map((n) => {
                  const activo = nichos.includes(n);
                  return (
                    <button
                      key={n}
                      onClick={() => setNichos((v) => (activo ? v.filter((x) => x !== n) : [...v, n]))}
                      aria-pressed={activo}
                      className={`rounded-full border border-solid px-4 py-2 text-sm font-light transition-colors ${activo ? "border-foreground bg-foreground text-background" : "border-miiles-gray-200 hover:bg-miiles-gray-50"}`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={nuevoNicho}
                  onChange={(e) => setNuevoNicho(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregarNicho(); } }}
                  placeholder="Otro nicho"
                  className="h-10 min-w-0 flex-1 rounded-full border border-solid border-[#E5E7EB] bg-transparent px-4 text-sm font-light outline-none placeholder:text-muted-foreground focus:border-foreground"
                />
                <button
                  onClick={agregarNicho}
                  disabled={!nuevoNicho.trim()}
                  className="h-10 shrink-0 rounded-full border border-solid border-miiles-gray-200 px-4 text-sm font-light hover:bg-miiles-gray-50 disabled:opacity-40"
                >
                  Agregar
                </button>
              </div>
              </div>
            )}

            {indice === 2 && (
              <div className="mt-6">
                <div className="flex flex-wrap gap-2">
                  {([["telefono", "Teléfono"], ["correo", "Correo electrónico"]] as const).map(([valor, etiqueta]) => (
                    <button
                      key={valor}
                      onClick={() => setMedio(valor)}
                      aria-pressed={medio === valor || medio === "ambos"}
                      className={`rounded-full border border-solid px-4 py-2 text-sm font-light transition-colors ${medio === valor || medio === "ambos" ? "border-foreground bg-foreground text-background" : "border-miiles-gray-200 hover:bg-miiles-gray-50"}`}
                    >
                      {etiqueta}
                    </button>
                  ))}
                </div>
                {(medio === "ambos" ? (["telefono", "correo"] as const) : [medio]).map((m) => (
                  <input
                    key={m}
                    value={m === "telefono" ? telefono : correo}
                    onChange={(e) => (m === "telefono" ? setTelefono(e.target.value) : setCorreo(e.target.value))}
                    type={m === "telefono" ? "tel" : "email"}
                    placeholder={m === "telefono" ? "+34 600 000 000" : "tu@correo.com"}
                    aria-label={m === "telefono" ? "Teléfono" : "Correo electrónico"}
                    className="mt-3 h-11 w-full rounded-md border border-solid border-[#E5E7EB] bg-transparent px-4 text-sm font-light outline-none placeholder:text-muted-foreground focus:border-foreground"
                  />
                ))}
              </div>
            )}

            {indice === 3 && (
              <div className="mt-6">
                <div className="grid gap-2">
                  {redes.map((r) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <select
                        value={r.canal}
                        onChange={(e) => setRedes((v) => v.map((x) => (x.id === r.id ? { ...x, canal: e.target.value } : x)))}
                        className="h-11 w-[8.5rem] shrink-0 rounded-md border border-solid border-[#E5E7EB] bg-transparent px-2 text-sm font-light outline-none focus:border-foreground"
                      >
                        {CANALES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input
                        value={r.valor}
                        onChange={(e) => setRedes((v) => v.map((x) => (x.id === r.id ? { ...x, valor: e.target.value } : x)))}
                        placeholder="@tuusuario"
                        className="h-11 min-w-0 flex-1 rounded-md border border-solid border-[#E5E7EB] bg-transparent px-3 text-sm font-light outline-none placeholder:text-muted-foreground focus:border-foreground"
                      />
                      <button onClick={() => setRedes((v) => v.filter((x) => x.id !== r.id))} aria-label={`Quitar ${r.canal}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-miiles-gray-50 hover:text-foreground"><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setRedes((v) => [...v, { id: Date.now(), canal: CANALES.find((c) => !v.some((x) => x.canal === c)) ?? "Web", valor: "" }])}
                  className="mt-3 flex items-center gap-1.5 text-sm font-light text-muted-foreground hover:text-foreground"
                >
                  <Plus className="h-4 w-4" /> Añadir canal
                </button>
              </div>
            )}

            {indice === 4 && (() => {
              const q = buscaFuente.trim().toLowerCase();
              const grupos = CATEGORIAS_GOOGLE
                .filter((g) => catFuente === "todas" || g.id === catFuente)
                .map((g) => ({ ...g, fuentes: g.fuentes.filter(([n]) => !q || n.toLowerCase().includes(q)) }))
                .filter((g) => g.fuentes.length > 0);
              return (
                <div className="mt-6">
                  <CarruselChips>
                    {[["todas", "Todas"], ...CATEGORIAS_GOOGLE.map((c) => [c.id, c.nombre])].map(([id, n]) => (
                      <button
                        key={id}
                        onClick={() => setCatFuente(id)}
                        aria-pressed={catFuente === id}
                        className={`shrink-0 whitespace-nowrap rounded-full border border-solid px-3.5 py-1.5 text-[13px] font-light transition-colors ${catFuente === id ? "border-foreground bg-foreground text-background" : "border-miiles-gray-200 hover:bg-miiles-gray-50"}`}
                      >
                        {n}
                      </button>
                    ))}
                  </CarruselChips>
                  <ListaDesvanecida className="mt-5 max-h-[270px] space-y-7 pr-1">
                    {grupos.map((g) => (
                      <section key={g.id}>
                        <div className="flex items-baseline gap-2">
                          <h3 className="text-[15px] font-normal">{g.nombre}</h3>
                          <span className="text-xs font-light text-muted-foreground">{g.ayuda}</span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {g.fuentes.map((f) => {
                            const nombre = f[0];
                            const familia = familiaDe(f);
                            const activa = tipografia === familia;
                            return (
                              <button
                                key={nombre}
                                onClick={() => setTipografia(familia)}
                                aria-pressed={activa}
                                className={`flex min-h-[72px] items-center rounded-lg border border-solid px-4 py-3 text-left transition-colors ${activa ? "border-foreground bg-foreground text-background" : "border-[#E5E7EB] hover:bg-miiles-gray-50"}`}
                              >
                                <span style={{ fontFamily: familia }} className="w-full truncate text-[22px] leading-tight">{nombre}</span>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                    {grupos.length === 0 && <p className="py-6 text-center text-sm font-light text-muted-foreground">No encontramos esa tipografía.</p>}
                  </ListaDesvanecida>
                </div>
              );
            })()}

            {indice === 5 && (
              <div className="mt-6 grid items-start gap-8 md:grid-cols-2">
                <div className="space-y-6">
                <div className="relative flex flex-wrap items-center gap-3">
                  {PALETA.map(([nombre, hex]) => {
                    const activo = coloresMarca.includes(hex);
                    return (
                      <button
                        key={hex}
                        onClick={() => {
                          if (!coloresMarca.includes(hex) && coloresMarca.length >= MAX_COLORES) { setAvisoColores(true); return; }
                          setColoresMarca((v) => (v.includes(hex) ? (v.length > 1 ? v.filter((x) => x !== hex) : v) : [...v, hex]));
                        }}
                        aria-label={nombre}
                        title={activo ? `Quitar ${nombre}` : `Agregar ${nombre}`}
                        aria-pressed={activo}
                        className={`h-9 w-9 rounded-full transition-all ${activo ? "scale-110 ring-[3px] ring-white shadow-[0_2px_8px_rgba(0,0,0,0.22)]" : ""}`}
                        style={{ background: hex }}
                      />
                    );
                  })}
                  <button
                    onClick={() => {
                      if (colorEditando !== null) { setColorEditando(null); setPickerAbierto(false); return; }
                      if (coloresMarca.length >= MAX_COLORES) { setAvisoColores(true); return; }
                      setColoresMarca((v) => [...v, "#BEFBB6"]);
                      setColorEditando(coloresMarca.length);
                      setPickerAbierto(true);
                    }}
                    aria-label="Agregar otro color"
                    aria-expanded={pickerAbierto}
                    className="relative h-9 w-9 rounded-full"
                    style={{ background: "conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)" }}
                  >
                    <span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-card"><Plus className="h-4 w-4" /></span>
                  </button>
                  {pickerAbierto && colorEditando !== null && (
                    <ColorPicker
                      valor={coloresMarca[colorEditando] ?? colorMarca}
                      onChange={(c) => setColoresMarca((v) => v.map((x, k) => (k === colorEditando ? c : x)))}
                      onClose={() => { setPickerAbierto(false); setColorEditando(null); }}
                    />
                  )}
                </div>

                <AnimatePresence initial={false}>
                  {avisoColores && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      role="alert"
                      className="rounded-lg bg-[#FDECEC] px-4 py-3 text-[13px] font-light leading-snug text-[#8A1C1C]"
                    >
                      Con demasiados, tu marca se dispersa y nadie la recuerda. Lo clásico es la regla 60-30-10: un color principal, uno de apoyo y uno de acento. Quita uno para agregar otro.
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* Tus colores: el primero es el principal. Toca uno para hacerlo principal; la x lo quita. */}
                <div>
                  <p className="text-xs font-light text-muted-foreground">Tus colores</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {coloresMarca.map((hex, k) => (
                      <div key={`${hex}-${k}`} className="flex items-center gap-2 rounded-full border border-solid border-[#E5E7EB] py-1 pl-1 pr-2">
                        <button
                          onClick={() => setColoresMarca((v) => [v[k], ...v.filter((_, j) => j !== k)])}
                          title={k === 0 ? "Color principal" : "Hacer principal"}
                          className="flex items-center gap-2"
                        >
                          <span className="h-6 w-6 rounded-full border border-solid border-black/10" style={{ background: hex }} />
                          <span className="text-[13px] font-light">{nombreColor(hex)}</span>
                          <span className="text-[11px] font-light uppercase text-muted-foreground">{hex.replace("#", "")}</span>
                          {k === 0 && <span className="rounded-full bg-foreground px-2 py-px text-[10px] text-background">Principal</span>}
                        </button>
                        {coloresMarca.length > 1 && (
                          <button
                            onClick={() => { setColoresMarca((v) => v.filter((_, j) => j !== k)); setPickerAbierto(false); setColorEditando(null); }}
                            aria-label={`Quitar ${nombreColor(hex)}`}
                            className="flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                </div>
                {!viajeMarca && !galeria ? <PreviewColores colores={coloresMarca} fuente={tipografia} ciclo={ciclo} layoutId="preview-marca" className="md:sticky md:top-0" /> : <div className="aspect-[2000/1216] w-full" />}
              </div>
            )}

            {indice === 6 && (
              <div className="mt-6 space-y-3">
                {testimonios.map((t) => (
                  <div key={t.id} className="flex items-start gap-2">
                    <div className="flex-1 space-y-2">
                      <input
                        value={t.nombre}
                        onChange={(e) => setTestimonios((v) => v.map((x) => (x.id === t.id ? { ...x, nombre: e.target.value } : x)))}
                        placeholder="Nombre del cliente"
                        className="h-11 w-full rounded-md border border-solid border-[#E5E7EB] bg-transparent px-4 text-sm font-light outline-none placeholder:text-muted-foreground focus:border-foreground"
                      />
                      <Textarea
                        value={t.texto}
                        onChange={(e) => setTestimonios((v) => v.map((x) => (x.id === t.id ? { ...x, texto: e.target.value } : x)))}
                        placeholder="¿Qué dijo de tu trabajo?"
                        className="min-h-[72px] resize-none rounded-md border border-solid border-[#E5E7EB] bg-transparent p-4 text-sm font-light leading-relaxed shadow-none focus-visible:border-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                    <button
                      onClick={() => setTestimonios((v) => v.filter((x) => x.id !== t.id))}
                      aria-label={`Quitar testimonio de ${t.nombre}`}
                      className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-miiles-gray-50 hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setTestimonios((v) => [...v, { id: Date.now(), nombre: "", texto: "" }])}
                  className="flex items-center gap-1.5 text-sm font-light text-muted-foreground hover:text-foreground"
                >
                  <Plus className="h-4 w-4" /> Añadir testimonio
                </button>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              {indice === 6 && (
                <button
                  onClick={() => irPaso("plantilla")}
                  className="text-sm font-light text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  {secundarios[indice]}
                </button>
              )}
              {indice === 2 && medio !== "ambos" && (
                <button onClick={() => setMedio("ambos")} className="ml-auto h-10 rounded-full bg-muted px-5 text-sm text-foreground hover:bg-miiles-gray-200">
                  Usar ambos
                </button>
              )}
              <button
                onClick={() => {
                  if (indice === 5) {
                    setViajeMarca(true);
                    setTimeout(() => { setGaleria(true); setViajeMarca(false); }, 1100);
                    return;
                  }
                  irPaso(siguiente);
                }}
                disabled={faltaDato}
                className={`${indice === 2 && medio !== "ambos" ? "" : "ml-auto "}h-10 rounded-full bg-black px-5 text-sm text-white disabled:opacity-40`}
              >
                {indice === 2 ? (medio === "telefono" ? "Continuar con teléfono" : medio === "correo" ? "Continuar con correo" : "Continuar con ambos") : primarios[indice]}
              </button>
            </div>
          </motion.div>
          </AnimatePresence>
          </div>
        </main>

        {/* Después del color: el preview se hace pequeño y entran otros ejemplos alrededor. */}
        {viajeMarca && (
          <div className="fixed inset-0 z-40 flex items-center justify-center px-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-background" />
            <PreviewColores colores={coloresMarca} fuente={tipografia} ciclo={ciclo} layoutId="preview-marca" className="relative max-w-[560px]" />
          </div>
        )}
        {galeria && (
          <div className="scrollbar-hide fixed inset-0 z-40 overflow-y-auto bg-background">
            <div className="flex min-h-full flex-col items-center justify-center px-6 pb-28 pt-10">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="text-center"
              >
                <p className="text-2xl font-normal">Así se ve tu marca</p>
                <p className="mt-2 text-sm font-light text-muted-foreground">Compárala con otros ejemplos. La tuya está en el centro.</p>
              </motion.div>
              <div className="mt-8 grid w-full max-w-[980px] grid-cols-3 gap-3">
                {Array.from({ length: 9 }).map((_, i) => {
                  if (i === 4) {
                    return (
                      <div key="tuya" className="relative">
                        <PreviewColores colores={coloresMarca} fuente={tipografia} ciclo={ciclo} layoutId="preview-marca" />
                        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="absolute bottom-2 right-2 z-20 rounded-full bg-white px-2 py-0.5 text-[10px] text-black">Tu marca</motion.span>
                      </div>
                    );
                  }
                  const e = EJEMPLOS_MARCA[i < 4 ? i : i - 1];
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4, delay: 0.12 + i * 0.05 }}
                      className="relative aspect-[2000/1216] overflow-hidden rounded-2xl border border-solid border-[#E5E7EB]"
                    >
                      <MarcaMini color={e.c} fuente={e.f} nombre={e.nombre} texto={e.texto} />
                    </motion.div>
                  );
                })}
              </div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.45, duration: 0.4 }}
                className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-5 rounded-full border border-solid border-[#E5E7EB] bg-white py-2 pl-6 pr-2"
              >
                <button onClick={() => setGaleria(false)} className="text-sm font-light text-muted-foreground underline underline-offset-4 hover:text-foreground">Volver</button>
                <button
                  onClick={() => { setColor(colorMarca); setFuente(tipografia); setGaleria(false); irPaso("testimonios"); }}
                  className="h-10 rounded-full bg-black px-6 text-sm text-white"
                >
                  Se ve bien
                </button>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Primera pantalla: el portafolio todavía vacío. Solo se ve la navegación y la tarjeta para crear.
  if (paso === "inicio") return (
    <div className="studio-component-workspace relative flex h-dvh flex-col overflow-hidden text-foreground">
      <header className="relative z-10 flex h-16 shrink-0 items-center gap-2 px-6">
        <button className="rounded-full border border-solid border-miiles-gray-200 px-4 py-2 text-sm font-light text-foreground hover:bg-miiles-gray-50">Mi estudio</button>
        <button aria-current="page" className="rounded-full border border-solid border-foreground bg-foreground px-4 py-2 text-sm font-light text-background">Mi portafolio</button>
      </header>
      <main className="scrollbar-hide relative z-10 flex min-h-0 flex-1 flex-wrap content-center items-center justify-center gap-5 overflow-y-auto px-6 pb-20">
        <button
          onClick={nuevoProyecto}
          onMouseEnter={() => setAbanico(true)}
          onMouseLeave={() => setAbanico(false)}
          onFocus={() => setAbanico(true)}
          onBlur={() => setAbanico(false)}
          className="flex min-h-[432px] w-full max-w-[448px] flex-col items-center justify-center gap-6 rounded-[24px] border border-solid border-[#E5E7EB] bg-card px-7 py-12 text-center transition-colors hover:bg-muted/30"
        >
          <CardWheelFan abierto={abanico} className="h-[6rem] w-[6rem]" />
          <span className="max-w-[18rem] text-[26px] font-normal leading-[1.15]">Crear nueva estrategia de portafolio</span>
          <span className="max-w-[16rem] text-[14px] font-light leading-snug text-muted-foreground">Las estrategias de portafolio te ayudan a crear más que un portafolio</span>
        </button>
        {/* Historial: cada estrategia guardada se abre donde la dejaste. */}
        {proyectos.map((pr) => (
          <div key={pr.id} className="group relative flex min-h-[432px] w-full max-w-[300px] flex-col overflow-hidden rounded-[24px] border border-solid border-[#E5E7EB] bg-card text-left">
            <button onClick={() => abrirProyecto(pr)} className="flex flex-1 flex-col text-left">
              <div className="flex h-[260px] w-full">
                {(pr.datos.coloresMarca.length ? pr.datos.coloresMarca : ["#E4E4E7"]).map((h, k) => <span key={k} className="h-full flex-1" style={{ background: h }} />)}
              </div>
              <div className="flex flex-1 flex-col gap-1 px-6 py-5">
                <span style={{ fontFamily: pr.datos.tipografia }} className="text-[22px] leading-tight">{pr.datos.nombre}</span>
                <span className="text-xs font-light text-muted-foreground">{NOMBRES_PASO[pr.datos.paso] ?? "Constructor"} · {pr.datos.hojas.length} secciones</span>
                <span className="mt-auto text-xs font-light text-muted-foreground">{haceCuanto(pr.actualizado)}</span>
              </div>
            </button>
            <button onClick={() => borrarProyecto(pr)} aria-label={`Borrar ${pr.datos.nombre}`} title="Borrar" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-foreground opacity-0 transition-opacity hover:bg-white group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </main>
    </div>
  );

  return (
    <MarcaCtx.Provider value={marcaElegida}>
    <div className="studio-component-workspace relative flex h-dvh flex-col overflow-hidden text-foreground">
      <header className="relative z-10 flex h-16 shrink-0 items-center gap-4 px-6">
        <button onClick={() => (app ? navigate(-1) : setPaso("inicio"))} title="Volver" aria-label="Volver" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"><ArrowLeft className="h-4 w-4" /></button>
        <span className="h-5 w-px bg-foreground/10" />
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-56 bg-transparent text-sm font-light text-muted-foreground outline-none focus:text-foreground" />
        <div className="ml-auto flex items-center gap-2">
          {paso === "constructor" && (
            <div className="flex rounded-full bg-card p-1 border border-[#E5E7EB]">
              {([[Undo2, "Deshacer (⌘Z)", deshacer, pasado.current.length], [Redo2, "Rehacer (⇧⌘Z)", rehacer, futuro.current.length]] as const).map(([I, l, fn, n]) => (
                <button key={l} onClick={fn} disabled={!n} title={l} aria-label={l} className="flex h-8 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted disabled:text-muted-foreground/40 disabled:hover:bg-transparent"><I className="h-4 w-4" /></button>
              ))}
            </div>
          )}
          <div className="flex rounded-full bg-card p-1 border border-[#E5E7EB]">
            {([["compu", Monitor], ["celular", Smartphone]] as const).map(([v, I]) => (
              <button key={v} onClick={() => setVista(v)} aria-label={v} aria-pressed={vista === v} className={`flex h-8 w-9 items-center justify-center rounded-full ${vista === v ? "bg-muted text-foreground" : "text-muted-foreground"}`}><I className="h-4 w-4" /></button>
            ))}
          </div>
          {/* Vista previa desactivada por ahora en esta versión. */}
          {false && <button onClick={() => setPreview(true)} aria-label="Vista previa" className="group flex h-10 items-center rounded-full border border-[#E5E7EB] bg-card px-3 text-sm">
            <Eye className="h-4 w-4 shrink-0" />
            {/* Solo el ojo; al pasar el mouse se abre y aparece el texto. */}
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-hover:ml-2 group-hover:max-w-[110px] group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-[110px] group-focus-visible:opacity-100">Vista previa</span>
          </button>}
          <button onClick={() => setPublicando(true)} className="h-10 rounded-full bg-black px-5 text-sm text-white">Descargar</button>
          {/* Ajustes, igual que en el dashboard: modo oscuro, idioma, cuenta. */}
          <QuickSettings />
        </div>
      </header>

      <main className="relative z-10 flex min-h-0 flex-1 gap-4 px-4 pb-4">
        {/* Izquierda: riel + secciones. Se esconde al editar */}
        {/* Ancho del lado izquierdo: se abre y se cierra con una curva suave; el panel se desliza y se desvanece a la vez. */}
        <div className="flex shrink-0 gap-4 overflow-hidden" style={{ width: editando ? 0 : panelAbierto ? 652 : 76, opacity: editando ? 0 : 1, transition: "width 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease" }}>
          <nav className={`flex h-fit w-[76px] shrink-0 flex-col items-center gap-1 self-start py-3 ${panel}`}>
            {RIEL.map(({ id, icon: I, label }) => (
              <button key={id} onClick={() => { if (riel === id && panelAbierto) setPanelAbierto(false); else { setRiel(id); setPanelAbierto(true); } }} aria-expanded={panelAbierto && riel === id} className={`flex w-16 flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] ${riel === id && panelAbierto ? "bg-muted text-foreground" : "text-foreground/75 hover:text-foreground"}`}><I className="h-5 w-5" strokeWidth={1.5} />{label}</button>
            ))}
          </nav>
          <aside
            className={`relative flex w-[560px] shrink-0 min-h-0 flex-col overflow-hidden ${panel}`}
            style={{
              opacity: panelAbierto ? 1 : 0,
              transform: panelAbierto ? "translateX(0) scale(1)" : "translateX(-24px) scale(0.98)",
              transformOrigin: "left center",
              transition: panelAbierto ? "opacity 320ms ease 120ms, transform 520ms cubic-bezier(0.22, 1, 0.36, 1)" : "opacity 200ms ease, transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
              pointerEvents: panelAbierto ? "auto" : "none",
            }}
          >
            {/* Ocultar el panel: queda solo el riel y la página se centra. */}
            <button onClick={() => setPanelAbierto(false)} title="Ocultar panel" aria-label="Ocultar panel" className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.5} /></button>
            {riel === "secciones" ? (<>
              <div className="shrink-0 space-y-4 border-b border-solid border-foreground/10 px-4 pb-4 pt-5">
                <h2 className="text-3xl leading-none" style={{ fontFamily: "'WelthCatritz', serif" }}>Secciones</h2>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar secciones" className="h-10 w-full rounded-md bg-muted pl-9 pr-3 text-sm outline-none" />
                </div>
                <div className="scrollbar-hide -mx-4 flex gap-1.5 overflow-x-auto px-4">
                  {(["Todas", ...TIPOS] as const).map((x) => (
                    <button key={x} onClick={() => setFiltro(x)} className={`h-8 shrink-0 rounded-full px-3.5 text-xs transition-colors hover:bg-muted hover:text-foreground ${filtro === x ? "text-foreground" : "text-muted-foreground"}`}>{x}</button>
                  ))}
                </div>
              </div>
              <div className="scrollbar-hide grid min-h-0 flex-1 grid-cols-3 content-start gap-3 overflow-y-auto p-3">
                {lista.map((c) => (
                  <button key={c.id} onClick={() => agregar(c)} className="group block w-full self-start rounded-[16px] border border-border p-1.5 text-left hover:bg-muted/60">
                    <div className="pointer-events-none overflow-hidden rounded-[10px]"><Bloque h={{ uid: c.id, s: c, t: c.titulo, x: c.texto, transicion: "normal" }} color={color} fuente={fuente} movil={false} /></div>
                  </button>
                ))}
              </div>
            </>) : riel === "texto" ? (
              <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
                <div className="space-y-4 border-b border-foreground/10 px-4 pb-4 pt-5">
                  <h2 className="text-[28px] font-normal leading-none" style={{ fontFamily: SANS }}>Texto</h2>
                  <p className="text-xs font-light leading-5 text-muted-foreground">Elige fuente, tamaño y peso para cada nivel. Así se lee tu página.</p>
                </div>
                <div className="divide-y divide-foreground/10">
                  {ESTILOS_TEXTO.map((e) => {
                    const v = estilos[e.id];
                    const set = (patch: Partial<typeof v>) => setEstilos((prev) => ({ ...prev, [e.id]: { ...prev[e.id], ...patch } }));
                    return (
                      <div key={e.id} className="space-y-3 px-4 py-4">
                        <div className="flex items-baseline justify-between">
                          <p className="text-sm">{e.label}</p>
                          <span className="text-[11px] font-light text-muted-foreground">{e.ayuda}</span>
                        </div>
                        <label className="block space-y-1.5 text-[11px] text-muted-foreground">Fuente
                          <span className="relative block">
                            <select value={v.fuente} onChange={(ev) => { set({ fuente: ev.target.value }); if (e.id === "h1") setFuente(ev.target.value); }} className="h-10 w-full appearance-none rounded-md bg-muted px-3 text-sm text-foreground outline-none">
                              {FUENTES.map(([l, val]) => <option key={l} value={val}>{l}</option>)}
                              {CATEGORIAS_GOOGLE.map((c) => (
                                <optgroup key={c.id} label={c.nombre}>
                                  {c.fuentes.filter((f) => !f[2]).map((f) => <option key={f[0]} value={familiaDe(f)}>{f[0]}</option>)}
                                </optgroup>
                              ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4" />
                          </span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block space-y-1.5 text-[11px] text-muted-foreground">Tamaño
                            <span className="relative block">
                              <select value={v.tamano} onChange={(ev) => set({ tamano: Number(ev.target.value) })} className="h-10 w-full appearance-none rounded-md bg-muted px-3 text-sm text-foreground outline-none">
                                {e.tamanos.map((t) => <option key={t} value={t}>{t} px</option>)}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4" />
                            </span>
                          </label>
                          <label className="block space-y-1.5 text-[11px] text-muted-foreground">Peso
                            <span className="relative block">
                              <select value={v.peso} onChange={(ev) => set({ peso: Number(ev.target.value) })} className="h-10 w-full appearance-none rounded-md bg-muted px-3 text-sm text-foreground outline-none">
                                {PESOS.map(([p, l]) => <option key={p} value={p}>{l}</option>)}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4" />
                            </span>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="px-4 py-4 text-[11px] font-light leading-5 text-muted-foreground">En el boceto solo se guarda la elección. Al armar tu página, cada nivel usa su fuente, tamaño y peso.</p>
              </div>
            ) : riel === "colores" ? (
              // Marca: como el kit de marca de Canva. Arriba la vista previa animada; a la izquierda, Colores y Tipografía.
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="shrink-0 px-4 pb-3 pt-5">
                  <h2 className="text-[28px] font-normal leading-none" style={{ fontFamily: SANS }}>Marca</h2>
                </div>
                <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3">
                  <div className="w-[120px] shrink-0 space-y-1 pt-1">
                    {([["colores", "Colores"], ["tipografia", "Tipografía"]] as const).map(([id, l]) => (
                      <button key={id} onClick={() => setMarcaSub(id)} aria-pressed={marcaSub === id} className={`flex h-10 w-full items-center rounded-full px-4 text-sm transition-colors ${marcaSub === id ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`}>{l}</button>
                    ))}
                  </div>
                  <div className="scrollbar-hide min-w-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden pb-4">
                    <PreviewColores colores={coloresMarca} fuente={fuente || tipografia} ciclo={ciclo} />
                    {marcaSub === "colores" ? (
                  // Como en Tipografía: «Color principal» arriba y «Otros colores» abajo. Se arrastran para cambiar la prioridad;
                  // el que queda arriba siempre es el principal. La x lo quita.
                  <div className="space-y-2">
                    <div className="space-y-4">
                      {([0, 1] as const).filter((g) => g === 0 || coloresMarca.length > 1).map((g) => (
                        <div key={g}>
                          <p className="px-1 text-[11px] text-muted-foreground">{g === 0 ? "Color principal" : "Otros colores"}</p>
                          <div className="mt-1 space-y-0.5">
                            {coloresMarca.map((hex, k) => ({ hex, k })).filter((x) => (g === 0 ? x.k === 0 : x.k > 0)).map(({ hex, k }) => (
                              <div key={`${hex}-${k}`} draggable
                                onDragStart={(e) => { setArrastraColor(k); e.dataTransfer.effectAllowed = "move"; }}
                                onDragOver={(e) => { e.preventDefault(); if (sobreColor !== k) setSobreColor(k); }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  // Se intercambian: el que arrastras toma el lugar del que está abajo, y ese pasa al lugar del que arrastraste.
                                  if (arrastraColor !== null && arrastraColor !== k) { const v = [...coloresMarca]; [v[arrastraColor], v[k]] = [v[k], v[arrastraColor]]; setColoresMarca(v); setColor(v[0]); }
                                  setArrastraColor(null); setSobreColor(null);
                                }}
                                onDragEnd={() => { setArrastraColor(null); setSobreColor(null); }}
                                title="Arrastra para cambiar la prioridad"
                                className={`flex cursor-grab items-center gap-3 rounded-lg px-1 py-1.5 transition-colors active:cursor-grabbing ${arrastraColor === k ? "opacity-40" : ""} ${sobreColor === k && arrastraColor !== null && arrastraColor !== k ? "bg-muted" : ""}`}>
                                <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <span className="h-7 w-7 shrink-0 rounded-full border border-solid border-black/10" style={{ background: hex }} />
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[15px] leading-tight">{nombreColor(hex)}</span>
                                  <span className="block text-[11px] font-light text-muted-foreground">{hex.toUpperCase()}</span>
                                </span>
                                {coloresMarca.length > 1 && (
                                  <button
                                    onClick={() => { const v = coloresMarca.filter((_, j) => j !== k); setColoresMarca(v); setColor(v[0]); }}
                                    aria-label={`Quitar ${nombreColor(hex)}`}
                                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                                  ><X className="h-3.5 w-3.5" /></button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    {coloresMarca.length < 5 && (
                      <div className="relative space-y-3 pt-1">
                        <button onClick={() => setMasColores((v) => !v)} aria-expanded={masColores}
                          className="flex h-9 items-center gap-2 rounded-full border border-solid border-[#E5E7EB] px-3.5 text-xs text-foreground hover:bg-muted dark:border-white/10">
                          <Plus className="h-3.5 w-3.5" /> {masColores ? "Ocultar colores" : "Agregar otros colores"}
                        </button>
                        {masColores && (
                          // Variantes de cada color, de claro a oscuro, sin nombres. Un toque lo agrega a tu marca.
                          // El selector de color personalizado va al final de la primera fila, en su propia columna.
                          <div className="space-y-1.5">
                            {VARIANTES.map((f, fi) => (
                              <div key={f.nombre} className="flex items-center gap-2">
                                {f.colores.map((h) => {
                                  const ya = coloresMarca.some((x) => x.toUpperCase() === h);
                                  return <button key={h} disabled={ya} onClick={() => setColoresMarca((v) => (v.length < 5 && !v.includes(h) ? [...v, h] : v))} aria-label={`Agregar ${nombreColor(h)} ${h}`} title={`${nombreColor(h)} · ${h}`}
                                    className={`h-6 w-6 shrink-0 rounded-full border border-solid border-black/10 transition-transform hover:scale-110 disabled:cursor-default disabled:opacity-30 disabled:hover:scale-100 dark:border-white/10`} style={{ background: h }} />;
                                })}
                                {fi === 0 && (
                                  <button
                                    onClick={() => { setColorEditando(coloresMarca.length); setColoresMarca((v) => [...v, "#BEFBB6"]); setPickerPagina(true); }}
                                    aria-label="Agregar otro color" title="Color personalizado"
                                    aria-expanded={pickerPagina}
                                    className="relative ml-3 h-6 w-6 shrink-0 rounded-full"
                                    style={{ background: "conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)" }}
                                  >
                                    <span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-card"><Plus className="h-3 w-3" /></span>
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {pickerPagina && colorEditando !== null && <ColorPicker valor={coloresMarca[colorEditando] ?? "#BEFBB6"} onChange={(c) => setColoresMarca((v) => v.map((x, j) => (j === colorEditando ? c : x)))} onClose={() => { setPickerPagina(false); setColorEditando(null); }} />}
                      </div>
                    )}
                    {coloresMarca.length >= 5 && <p className="text-[11px] font-light text-muted-foreground">Con demasiados colores tu marca se dispersa. Quita uno para agregar otro.</p>}
                  </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Niveles: tocas uno y eliges su letra abajo. */}
                        <div className="space-y-1.5">
                          {NIVELES.map(([id, corto, nombreNivel]) => {
                            const fam = fuentesNivel[id] || fuente || tipografia;
                            return (
                              <button key={id} onClick={() => setNivelFuente(id)} aria-pressed={nivelFuente === id} className={`flex w-full flex-col items-start px-1 py-2 text-left transition-opacity ${nivelFuente === id ? "text-foreground" : "text-foreground opacity-40 hover:opacity-80"}`}>
                                <span className="text-[11px] text-muted-foreground"><span className="font-medium">{corto}</span> · {nombreNivel}</span>
                                <span style={{ fontFamily: fam }} className="mt-0.5 truncate text-[20px] leading-tight">{nombreFuente(fam) ?? "De la plantilla"}</span>
                              </button>
                            );
                          })}
                        </div>
                        {/* Las categorías se quedan pegadas arriba al bajar por la lista de fuentes. */}
                        <div className="sticky top-0 z-10 bg-card py-2">
                        <CarruselChips>
                          {[["todas", "Todas"], ...CATEGORIAS_GOOGLE.map((c) => [c.id, c.nombre])].map(([id, n]) => (
                            <button key={id} onClick={() => setCatFuente(id)} className={`h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs transition-colors hover:bg-muted hover:text-foreground ${catFuente === id ? "text-foreground" : "text-muted-foreground"}`}>{n}</button>
                          ))}
                        </CarruselChips>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {CATEGORIAS_GOOGLE.filter((c) => catFuente === "todas" || c.id === catFuente).flatMap((c) => c.fuentes).map((f) => {
                            const fam = familiaDe(f);
                            const activa = (fuentesNivel[nivelFuente] || fuente || tipografia) === fam;
                            return (
                              <button key={f[0]} onClick={() => {
                                setFuentesNivel((v) => ({ ...v, [nivelFuente]: fam }));
                              }} aria-pressed={activa} className={`flex min-h-[56px] items-center rounded-[16px] border border-solid px-3 text-left transition-colors ${activa ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-[#E5E7EB] hover:bg-muted dark:border-white/10"}`}>
                                <span style={{ fontFamily: fam }} className="truncate text-[17px]">{f[0]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
                <div className="space-y-3 border-b border-foreground/10 px-4 pb-4 pt-5">
                  <h2 className="text-[28px] font-normal leading-none" style={{ fontFamily: SANS }}>Páginas</h2>
                </div>
                <div className="grid grid-cols-3 gap-3 p-3">
                  {/* Sin títulos: la miniatura y, al pasar el mouse, el video de vista previa (como en Estudio). */}
                  {PLANTILLAS.filter((x) => x !== "Todas").map((nombre, idx) => {
                    const t = STUDIO_TEMPLATES.find((x) => x.title === nombre) ?? null;
                    const primera = CATALOGO.find((c) => c.plantilla === nombre);
                    const secs = CATALOGO.filter((c) => c.plantilla === nombre);
                    const abierto = paginaMenu === nombre;
                    return (
                      <div key={nombre} className="relative" onClick={(e) => e.stopPropagation()}>
                        <TarjetaPlantilla
                          nombre={nombre}
                          detalle=""
                          sinTexto
                          plantilla={t}
                          alElegir={() => setPaginaMenu(abierto ? null : nombre)}
                          respaldo={primera ? <Bloque h={{ uid: `pg-${nombre}`, s: primera, t: primera.titulo, x: primera.texto, transicion: "normal" }} color={color} fuente={fuente} movil={false} /> : null}
                        />
                        <AnimatePresence>
                          {abierto && (
                            <motion.div
                              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }}
                              className={`absolute top-full z-30 mt-1.5 w-[200px] rounded-xl border border-solid border-[#E5E7EB] bg-white p-1 ${idx % 3 === 2 ? "right-0" : "left-0"}`} 
                            >
                              <p className="px-2.5 pb-1 pt-1.5 text-xs text-muted-foreground">{nombre} · {secs.length} secciones</p>
                              {([
                                [ListPlus, "Agregar al final",
                                  () => { const i = hojas.length; setHojas((h) => [...h, ...secs.map((x) => nueva(x))]); ir(i); }],
                                [Replace, "Reemplazar todo",
                                  () => { setHojas(secs.map((x) => nueva(x))); setEditando(false); setCopiaAbierta(false); ir(0); }],
                                [Eye, "Ver la página", () => {
                                  // Abre la plantilla original publicada en wearemiiles.com (si no tiene, la vista de aquí).
                                  const num = (secs[0] && vivaDe(secs[0].id)?.carpeta.match(/ugc-v(\d+)/)?.[1]) ?? t?.slug.match(/v(\d+)$/)?.[1];
                                  if (num) window.open(`https://wearemiiles.com/ugc-v${num}/`, "_blank", "noopener"); else setPlantillaAbierta(nombre);
                                }],
                              ] as [typeof Eye, string, () => void][]).map(([Icon, titulo, fn]) => (
                                <button key={titulo} onClick={() => { fn(); setPaginaMenu(null); }} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-foreground hover:bg-muted">
                                  <Icon className="h-4 w-4 shrink-0" /> {titulo}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Centro: la página completa + índice de secciones abajo */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div ref={lienzo} className="flex min-h-0 flex-1 items-center justify-center py-2">
            {!actual && (
              // Una sección en blanco: el + abre el panel de secciones (igual que el + del dock de abajo).
              <button
                onClick={() => { setEditando(false); setRiel("secciones"); setPanelAbierto(true); }}
                aria-label="Agregar sección"
                className="group flex aspect-[16/9] w-[min(100%,860px)] flex-col items-center justify-center gap-3 border border-dashed border-[#D4D4D8] bg-white text-center transition-colors hover:bg-miiles-gray-50"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F4F4F5] text-black transition-transform group-hover:scale-105"><Plus className="h-6 w-6" /></span>
                <span className="text-sm text-foreground">Agregar sección</span>
              </button>
            )}
            {actual && (
              <div className={`group relative bg-white border border-[#E5E7EB] transition-all duration-500 ${movil ? "w-[390px]" : "w-[min(100%,860px)]"}`}>
                {/* Demostración de la transición: esta sección y la siguiente (o una en blanco), como se verían al hacer scroll. */}
                {/* Copiar esta sección para tu IA: dentro de la página, arriba a la izquierda (espejo de «Editar», que va a la derecha).
                    Al tocarlo se abre una tarjeta blanca con Claude, ChatGPT y Gemini, una vista previa del código y el botón «Copiar esta sección». */}
                <div className={`absolute left-2 top-2 z-40 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100 ${copiaAbierta ? "opacity-100" : "opacity-0"}`}>
                  <button
                    onClick={async () => { if (copiaAbierta) { setCopiaAbierta(false); return; } setEditando(false); setCodigoSeccion("Cargando código…"); setCopiaAbierta(true); setCodigoSeccion(await codigoDe(actual)); }}
                    aria-label="Copiar esta sección para tu IA"
                    title="Recrear esta sección"
                    aria-expanded={copiaAbierta}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border border-solid transition-colors ${copiaAbierta ? "border-black bg-black text-white" : "border-[#E5E7EB] bg-white text-black hover:bg-[#F4F4F5]"}`}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                <AnimatePresence>
                  {demo && <DemoTransicion key={demo.n} tipo={demo.tipo} actual={actual} siguiente={hojas[sel + 1] ?? null} anterior={hojas[sel - 1] ?? null} color={color} fuente={fuente} />}
                </AnimatePresence>
                <div ref={scrollPagina} onScroll={alScroll} className="scrollbar-hide relative max-h-[calc(100dvh-230px)] overflow-y-auto">
                  {hojas.map((h, k) => {
                    const viva = vivaDe(h.s.id);
                    const clave = h.uid + "-" + (recargas[h.uid] ?? 0);
                    return (
                      <div key={h.uid} data-hoja={k} data-fijo={hojas[k + 1]?.transicion === "encima" ? "" : undefined} data-fade={k > 0 && h.transicion === "desvanecer" ? "" : undefined} data-revela={h.transicion === "revelar" ? "" : undefined}
                        data-uid={h.uid} className={`w-full bg-white ${hojas[k + 1]?.transicion === "encima" ? "sticky" : "relative"} ${h.transicion === "revelar" ? "overflow-hidden" : ""}`} style={{ zIndex: k + 1 }}>
                        {viva && !cargadas.has(h.uid)
                          // Carga optimizada: hasta que la sección está cerca, se muestra su captura (mismo tamaño).
                          ? <div className="w-full bg-white" style={{ aspectRatio: movil ? "390 / 844" : `1280 / ${viva.alto}` }}>{h.s.img && !movil && <img src={h.s.img} alt="" className="h-full w-full object-cover object-top" draggable={false} />}</div>
                          : viva
                          ? <PlantillaViva key={clave} onRueda={rueda} onMovidaPropia={() => { const caja = scrollPagina.current; const el = caja?.querySelector<HTMLElement>(`[data-hoja="${k}"]`); if (caja && el) colocarVentana(caja, el, el.hasAttribute("data-revela")); }} ventana={altoVista || undefined} movil={movil} carpeta={viva.carpeta} selector={viva.selector} alto={viva.alto} inicial={{ titulo: viva.titulo, texto: "" }} omitir={viva.omitir} tituloSel={viva.tituloSel} onDisponibles={(ids) => setDisp((d) => (d[h.s.id]?.join() === ids.join() ? d : { ...d, [h.s.id]: ids }))} colores={h.colores} onAnalisis={(a) => setAnalisis((x) => (JSON.stringify(x[h.s.id]) === JSON.stringify(a) ? x : { ...x, [h.s.id]: a }))} onBotones={(bs) => setBotones((b) => (b[h.s.id]?.length === bs.length && b[h.s.id].every((x, j) => x.nombre === bs[j].nombre) ? b : { ...b, [h.s.id]: bs }))} color={color.match(/#[0-9a-f]{6}/i)?.[0]} secundarios={coloresMarca.slice(1)} fuente={fuente} fuenteGoogle={FUENTES_GOOGLE.find((g) => g[1] === fuente && SOLO_GOOGLE.includes(g[0]))?.[0]} googles={Object.values(marcaElegida.fuentes ?? {}).map((fam) => FUENTES_GOOGLE.find((g) => g[1] === fam && SOLO_GOOGLE.includes(g[0]))?.[0]).filter(Boolean) as string[]} fuentes={marcaElegida.fuentes} hoja={{ t: h.t, x: h.x, campos: h.campos }} />
                          : <ModoAnimado.Provider key={clave} value="scroll"><Bloque h={h} color={color} fuente={fuente} movil={movil} /></ModoAnimado.Provider>}
                      </div>
                    );
                  })}
                </div>
                <div className="absolute right-2 top-2 z-40 flex items-center gap-1 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100">
                  {!editando && <button title="Editar" onClick={() => { setCopiaAbierta(false); abrirEditor(sel); }} className="flex h-9 items-center gap-1.5 rounded-full bg-black px-3.5 text-xs text-white"><Pencil className="h-3.5 w-3.5" /> Editar</button>}
                  <div className="flex rounded-full bg-white text-black border border-[#E5E7EB]">
                    {[[ArrowUp, () => mover(sel, sel - 1), "Subir"], [ArrowDown, () => mover(sel, sel + 1), "Bajar"], [RotateCw, () => setRecargas((r) => ({ ...r, [actual.uid]: (r[actual.uid] ?? 0) + 1 })), "Recargar sección"], [CopyPlus, () => duplicar(sel), "Duplicar"], [Trash2, () => quitar(sel), "Quitar"]].map(([I, fn, l]) => {
                      const Icon = I as typeof ArrowUp;
                      return <button key={l as string} title={l as string} onClick={() => (fn as () => void)()} className="flex h-9 w-9 items-center justify-center rounded-full text-black hover:bg-[#F4F4F5]"><Icon className="h-4 w-4" /></button>;
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* Índice tipo dock de Mac: miniaturas pequeñas que crecen al acercar el mouse; se arrastran para ordenar */}
          <div
            onMouseMove={(e) => ratonDock.set(e.clientX)}
            onMouseLeave={() => ratonDock.set(Infinity)}
            className="scrollbar-hide mx-auto mt-2 flex h-[76px] max-w-full shrink-0 items-end gap-2 overflow-x-auto px-3 pb-1.5"
          >
            {hojas.map((h, i) => (
              <div key={h.uid} draggable
                onDragStart={() => { arrastra.current = i; setArrastrando(i); setMenu(null); }}
                onDragEnd={() => { arrastra.current = null; setArrastrando(null); setDestino(null); }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (arrastra.current === null) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setDestino(e.clientX < r.left + r.width / 2 ? i : i + 1);
                }}
                onDrop={(e) => { e.preventDefault(); if (arrastra.current !== null && destino !== null) moverA(arrastra.current, destino); arrastra.current = null; setArrastrando(null); setDestino(null); }}
                onClick={() => ir(i)} className="group/h relative shrink-0 cursor-pointer transition-opacity"
                style={{ opacity: arrastrando === i ? 0.35 : 1 }}>
                <ItemDock raton={ratonDock} className="relative overflow-hidden bg-white">
                  <div className="pointer-events-none h-full overflow-hidden"><Bloque h={h} color={color} fuente={fuente} movil={false} /></div>
                  <span className="absolute bottom-0.5 left-0.5 bg-black px-1 text-[9px] text-white">{i + 1}</span>
                </ItemDock>
                {/* La hoja seleccionada lleva un punto abajo, como las apps abiertas del dock. */}
                <span className="pointer-events-none absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-black transition-opacity" style={{ opacity: i === sel ? 1 : 0 }} />
                {/* Línea que marca dónde cae la hoja (como al mover una tarjeta entre columnas de un tablero) */}
                {arrastrando !== null && destino === i && <span className="pointer-events-none absolute -left-[7px] top-0 h-full w-[3px] rounded-full" style={{ background: color }} />}
                {arrastrando !== null && destino === hojas.length && i === hojas.length - 1 && <span className="pointer-events-none absolute -right-[7px] top-0 h-full w-[3px] rounded-full" style={{ background: color }} />}
                <button
                  title="Más opciones" aria-label="Más opciones"
                  onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenu({ i, x: r.left + r.width / 2, y: r.top }); }}
                  className={`absolute left-1/2 top-1 flex h-5 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-black transition-opacity ${menu?.i === i ? "opacity-100" : "opacity-0 group-hover/h:opacity-100 focus-visible:opacity-100"}`}
                ><MoreHorizontal className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            <button onClick={() => { setEditando(false); setRiel("secciones"); setPanelAbierto(true); }} title="Agregar sección" aria-label="Agregar sección" className="flex h-8 w-8 shrink-0 items-center justify-center bg-card"><Plus className="h-4 w-4" /></button>
          </div>
          {/* Menú de la hoja: flota arriba de la miniatura, sin sombra, con borde gris */}
          <AnimatePresence>
            {menu && hojas[menu.i] && (
              <motion.div
                key="menu-hoja"
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.14 }}
                onClick={(e) => e.stopPropagation()}
                className="fixed z-50 w-44 rounded-lg border border-[#E5E7EB] bg-white p-1"
                style={{ left: Math.max(8, menu.x - 88), top: menu.y - 160 }}
              >
                {([
                  [CopyPlus, "Duplicar", () => duplicar(menu.i), true],
                  [Copy, "Copiar", () => setCopiada({ ...hojas[menu.i] }), true],
                  [ClipboardPaste, "Pegar después", () => pegar(menu.i), !!copiada],
                  [Trash2, "Borrar", () => quitar(menu.i), hojas.length > 1],
                ] as [typeof Copy, string, () => void, boolean][]).map(([Icon, label, fn, activo]) => (
                  <button key={label} disabled={!activo} onClick={() => { fn(); setMenu(null); }}
                    className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm hover:bg-muted disabled:opacity-35 disabled:hover:bg-transparent">
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Derecha: copiar la sección para tu IA. Igual que el panel de Editar, pero más corto. */}
        <div className="shrink-0 self-start overflow-hidden transition-all duration-500 ease-out" style={{ width: copiaAbierta ? 340 : 0, opacity: copiaAbierta ? 1 : 0 }}>
          {actual && (
            <aside className={`w-[340px] space-y-4 p-5 ${panel}`}>
              <div className="flex items-start justify-between">
                <div><span className="text-xs font-light text-muted-foreground">Sección {sel + 1} · {CATEGORIA[actual.s.tipo]}</span><h1 className="mt-2 text-2xl font-normal leading-snug">Recrear esta sección</h1></div>
                <button onClick={() => setCopiaAbierta(false)} className="rounded-full bg-black px-4 py-2 text-xs text-white">Cerrar</button>
              </div>
              <div className="flex items-center gap-2">{AGENTES_PUBLICAR.map((a) => <img key={a.id} src={a.logo} alt={a.nombre} title={a.nombre} className={`h-5 w-5${logoOscuro(a.logo)}`} />)}</div>
              <CodigoConDesvanecido texto={codigoSeccion.slice(0, 4000) + (codigoSeccion.length > 4000 ? "\n…" : "")} />
              <button
                onClick={() => { navigator.clipboard?.writeText(promptSeccion(actual) + "\n\nCódigo de la sección:\n" + codigoSeccion); setSeccionCopiada(true); setTimeout(() => setSeccionCopiada(false), 1800); }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-black text-sm text-white"
              >
                {seccionCopiada ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{seccionCopiada ? "¡Copiado!" : "Copiar esta sección"}
              </button>
            </aside>
          )}
        </div>

        {/* Derecha: editor de la sección (oculto hasta que tocas el lápiz) */}
        <div className="shrink-0 overflow-hidden transition-all duration-500 ease-out" style={{ width: editando ? 340 : 0, opacity: editando ? 1 : 0 }}>
          {actual && (
            <aside className={`scrollbar-hide h-full w-[340px] space-y-6 overflow-y-auto p-5 ${panel}`}>
              {/* Copiar y Cerrar flotan fijos arriba a la derecha mientras se baja por el panel. */}
              <div className="sticky top-3 z-20 h-0">
                <div className="absolute right-0 top-0 flex items-center gap-2">
                  <button onClick={async () => { setEditando(false); setCodigoSeccion("Cargando código…"); setCopiaAbierta(true); setCodigoSeccion(await codigoDe(actual)); }} aria-label="Copiar" title="Recrear esta sección" className="flex h-9 w-9 items-center justify-center rounded-full border border-solid border-[#E5E7EB] bg-white text-black hover:bg-[#F4F4F5]"><Copy className="h-4 w-4" /></button>
                  <button onClick={() => setEditando(false)} className="h-9 rounded-full bg-black px-4 text-xs text-white">Cerrar</button>
                </div>
              </div>
              <div className="!mt-0 pr-28">
                <span className="text-xs font-light text-muted-foreground">{actual.s.plantilla}</span>
                <h1 className="mt-2 text-2xl font-normal leading-snug">Prueba otras combinaciones</h1>
                <p className="mt-1 text-sm text-muted-foreground">{actual.s.tipo}</p>
              </div>
              {/* Colores propios de esta sección: Fondo, Acentos y Botones. Vacío = como venga de la plantilla. */}
              <div className="space-y-5">
                <p className="text-xs text-muted-foreground">Colores</p>
                {(() => {
                  const viva = vivaDe(actual.s.id);
                  const col = actual.colores ?? {};
                  const bs = botones[actual.s.id] ?? [];
                  const paleta = (valor: string | undefined, poner: (v: string | undefined) => void, op?: { sinOriginal?: boolean; defecto?: string | null }) => {
                    const fijos = [...coloresMarca, "#FFFFFF", "#000000"].map((x) => x.toUpperCase());
                    // Si eligió un color fuera de la marca, se muestra como un círculo más (y queda marcado).
                    const propio = valor && !fijos.includes(valor.toUpperCase()) ? [valor] : [];
                    return (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 py-1">
                      {([...(op?.sinOriginal ? [] : [undefined]), ...coloresMarca, "#FFFFFF", "#000000", ...propio] as (string | undefined)[]).map((c) => {
                        const elegido = (valor ?? "").toUpperCase() === (c ?? "").toUpperCase();
                        return (
                          <button key={c ?? "sin"} title={c ?? "Sin cambio (como la plantilla)"} aria-label={c ? `Color ${c}` : "Sin cambio"} aria-pressed={elegido}
                            onClick={() => poner(c)} style={c ? { background: c } : undefined}
                            className={`relative h-7 w-7 shrink-0 rounded-full border-solid bg-card ${elegido ? "border-[3px] border-white shadow-[0_1px_4px_rgba(0,0,0,0.35)] dark:border-black dark:shadow-none" : "border border-[#E5E7EB] dark:border-white/10"}`}>
                            {!c && <span className="absolute left-1/2 top-1/2 h-7 w-px -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#9CA3AF]" />}
                          </button>
                        );
                      })}
                      <button title="Otro color" aria-label="Elegir otro color" onClick={() => setSelectorLibre({ valor: valor ?? op?.defecto ?? coloresMarca[0] ?? "#4059F1", poner: (v) => poner(v) })}
                        className="relative h-7 w-7 shrink-0 rounded-full" style={{ background: "conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)" }}>
                        <span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-card"><Plus className="h-3.5 w-3.5" /></span>
                      </button>
                    </div>
                    );
                  };
                  const fila = (etiqueta: string, valor: string | undefined, poner: (v: string | undefined) => void, defecto?: string | null) => (
                    <div><p className="text-xs font-light text-muted-foreground">{etiqueta}</p>{paleta(valor, poner, { defecto })}</div>
                  );
                  const pon = (k: "fondo" | "texto" | "acento" | "botones", v: string | undefined) => editar({ colores: { ...col, [k]: v } });
                  const an = analisis[actual.s.id];
                  // Fondo: sólido o degradado. Sin cambios manda lo que trae la sección.
                  const modoFondo = col.degradado?.length ? "degradado" : col.fondo ? "solido" : (an?.fondo.tipo ?? "solido");
                  const base = an?.fondo.tipo === "degradado" ? an.fondo.colores : [an?.fondo.colores[0] ?? "#FFFFFF", coloresMarca[0] ?? "#000000"];
                  const reparto = (i: number, n: number) => (n > 1 ? (i / (n - 1)) * 100 : 0);
                  const baseParadas = base.map((c, i) => ({ color: c, pos: an?.fondo.tipo === "degradado" ? (an.fondo.posiciones?.[i] ?? reparto(i, base.length)) : reparto(i, base.length) }));
                  const paradas = col.degradado?.length ? col.degradado.map((c, i) => ({ color: c, pos: col.posiciones?.[i] ?? reparto(i, col.degradado!.length) })) : baseParadas;
                  // Guarda las paradas ordenadas por posición y deja elegida la que se tocó.
                  const ponParadas = (ps: { color: string; pos: number }[], elegida?: { color: string; pos: number }) => {
                    const o = [...ps].sort((a, b) => a.pos - b.pos);
                    editar({ colores: { ...col, fondo: undefined, degradado: o.map((x) => x.color), posiciones: o.map((x) => Math.round(x.pos)) } });
                    if (elegida) setParadaSel(Math.max(0, o.indexOf(elegida)));
                  };
                  const iSel = Math.min(paradaSel, paradas.length - 1);
                  const ponModo = (m: "solido" | "degradado") => {
                    if (m === "solido") editar({ colores: { ...col, degradado: undefined, posiciones: undefined, fondo: an?.fondo.tipo === "solido" ? undefined : base[0] } });
                    else editar({ colores: { ...col, fondo: undefined, degradado: an?.fondo.tipo === "degradado" ? undefined : base, posiciones: undefined } });
                  };

                  const ponBoton = (i: number, v: string | undefined) => {
                    const boton = { ...(col.boton ?? {}) };
                    if (v) boton[i] = v; else delete boton[i];
                    editar({ colores: { ...col, boton: Object.keys(boton).length ? boton : undefined } });
                  };
                  return (
                    <>
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-light text-muted-foreground">Fondo</p>
                          {viva && (
                            <div className="flex rounded-full border border-solid border-[#E5E7EB] p-0.5 dark:border-white/10">
                              {(["solido", "degradado"] as const).map((m) => (
                                <button key={m} onClick={() => ponModo(m)} aria-pressed={modoFondo === m}
                                  className={`h-6 rounded-full px-2.5 text-[11px] transition-colors ${modoFondo === m ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                                  {m === "solido" ? "Sólido" : "Degradado"}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        {modoFondo === "solido" || !viva ? paleta(col.fondo, (v) => editar({ colores: { ...col, degradado: undefined, posiciones: undefined, fondo: v } }), { defecto: an?.fondo.colores[0] }) : (
                          <div className="mt-2 space-y-2">
                            {/* Editor tipo Figma: bolitas que se arrastran; clic en la barra agrega un color; Borrar quita el elegido. */}
                            <div className="flex items-center gap-2">
                              <EditorDegradado paradas={paradas} sel={iSel} onSel={setParadaSel} onCambio={ponParadas} />
                              <button title="Invertir el orden" aria-label="Invertir el orden del degradado" onClick={() => ponParadas(paradas.map((x) => ({ ...x, pos: 100 - x.pos })))}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-solid border-[#E5E7EB] text-foreground hover:bg-muted dark:border-white/10"><ArrowUpDown className="h-3.5 w-3.5" /></button>
                            </div>
                            <p className="text-[11px] font-light text-muted-foreground">Color {iSel + 1} · {Math.round(paradas[iSel]?.pos ?? 0)}%</p>
                            {paleta(paradas[iSel]?.color, (v) => { if (v) ponParadas(paradas.map((x, j) => (j === iSel ? { ...x, color: v } : x))); }, { sinOriginal: true })}
                            <p className="text-[11px] font-light leading-4 text-muted-foreground">Toca la barra para agregar un color, arrastra los círculos para moverlos y usa Borrar para quitar el elegido.</p>
                          </div>
                        )}
                      </div>
                      {viva && an?.texto && fila("Texto", col.texto, (v) => pon("texto", v), an.texto)}
                      {viva && an?.acento && fila("Acentos", col.acento, (v) => pon("acento", v), an.acento)}
                      {viva && bs.length > 0 && fila("Botones", col.botones, (v) => pon("botones", v))}
                      {viva && bs.length > 1 && (
                        <div className="space-y-3 pt-1">
                          <p className="text-xs text-muted-foreground">Botones de esta sección</p>
                          {bs.map((b) => (
                            <div key={b.i}><p className="text-xs font-light text-muted-foreground">«{b.nombre}»</p>{paleta(col.boton?.[b.i], (v) => ponBoton(b.i, v))}</div>
                          ))}
                        </div>
                      )}
                      {!viva && <p className="text-[11px] font-light leading-5 text-muted-foreground">En las secciones de Miiles solo se puede cambiar el fondo.</p>}
                    </>
                  );
                })()}
              </div>
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Transición de entrada</p>
                {/* Tarjetas cuadradas: el ícono muestra el movimiento al pasar el cursor. */}
                <div className="grid grid-cols-2 gap-2">
                  {TRANSICIONES.map((x) => {
                    const activa = actual.transicion === x.id;
                    return (
                      <button key={x.id} aria-pressed={activa} onClick={() => { editar({ transicion: x.id }); setDemo({ tipo: x.id, n: Date.now() }); }}
                        className={`group/tr flex flex-col items-center gap-2 rounded-[16px] border border-solid px-2 pb-2.5 pt-3 transition-colors ${activa ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black" : "border-[#E5E7EB] text-muted-foreground hover:bg-muted dark:border-white/10"}`}>
                        <IconoTransicion tipo={x.id} activa={activa} />
                        <span className="text-xs">{x.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {sel === 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-foreground">Smooth scroll</p>
                    <button role="switch" aria-checked={smooth} aria-label="Smooth scroll" onClick={() => setSmooth((v) => !v)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${smooth ? "bg-black" : "bg-[#D4D4D8]"}`}>
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${smooth ? "left-[22px]" : "left-0.5"}`} />
                    </button>
                  </div>
                  <p className="text-[11px] font-light leading-5 text-muted-foreground">El scroll de toda tu página se siente suave.</p>
                </div>
              )}
            </aside>
          )}
        </div>
      </main>

      {preview && <VistaPrevia hojas={hojas} smooth={smooth} movil={movil} color={color} fuente={fuente} onClose={() => setPreview(false)} />}

      {selectorLibre && (
        <ColorPicker soloSolido valor={selectorLibre.valor}
          onChange={(c) => { const hex = c.match(/#[0-9a-f]{6}/i)?.[0]; if (hex) selectorLibre.poner(hex.toUpperCase()); }}
          onClose={() => setSelectorLibre(null)} />
      )}

      {/* Ampliar plantilla: la página de ejemplo completa, como está en la app. */}
      {plantillaAbierta && (
        <div className="scrollbar-hide fixed inset-0 z-[55] overflow-y-auto bg-white">
          <div className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-solid border-[#E5E7EB] bg-white px-5">
            <button onClick={() => setPlantillaAbierta(null)} aria-label="Cerrar" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
            <span className="text-sm">Plantilla {plantillaAbierta}</span>
            <span className="text-xs font-light text-muted-foreground">Ejemplo de Miiles</span>
          </div>
          <div className="mx-auto w-full max-w-[1240px]">
            {CATALOGO.filter((c) => c.plantilla === plantillaAbierta).map((c) => (
              <div key={c.id} className="w-full bg-white">
                <Bloque h={{ uid: `ver-${c.id}`, s: c, t: c.titulo, x: c.texto, transicion: "normal" }} color={color} fuente={fuente} movil={false} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Publicar: 1) eliges tu agente; 2) tres pasos visuales: descargar el zip, subirlo y pegar el prompt. */}
      {publicando && (() => {
        const AG = AGENTES_PUBLICAR.find((x) => x.id === agente);
        const cerrar = () => { setPublicando(false); setAgente(null); setPromptCopiado(false); };
        const prompt = promptPublicar(AG?.nombre ?? "tu IA", nombreArchivo);
        return (
          <div className="scrollbar-hide fixed inset-0 z-[60] overflow-y-auto bg-background text-foreground">
            <button onClick={cerrar} aria-label="Cerrar" className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted">
              <X className="h-4 w-4" />
            </button>
            <div className="flex min-h-full flex-col items-center justify-center px-6 py-14">
              <AnimatePresence mode="wait" initial={false}>
                {!AG ? (
                  <motion.div key="elige" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="flex w-full max-w-[620px] flex-col items-center text-center">
                    <div className="w-full max-w-[440px] overflow-hidden rounded-lg border border-solid border-[#E5E7EB] bg-white">
                      {hojas[0] ? <div className="pointer-events-none"><Bloque h={hojas[0]} color={color} fuente={fuente} movil={false} /></div> : <div className="aspect-video bg-muted" />}
                    </div>
                    <h2 className="mt-8 text-[28px] font-normal leading-tight text-foreground">Deja que tu agente agregue los detalles finales</h2>
                    <p className="mt-9 text-sm text-foreground">Selecciona a tu agente para publicarla</p>
                    <div className="mt-4 grid w-full grid-cols-3 gap-3">
                      {AGENTES_PUBLICAR.map((x) => (
                        <button key={x.id} onClick={() => setAgente(x.id)} className="flex flex-col items-center gap-3 rounded-2xl border border-solid border-[#E5E7EB] bg-card px-4 py-6 transition-colors hover:border-foreground">
                          <img src={x.logo} alt="" className={`h-9 w-9${logoOscuro(x.logo)}`} />
                          <span className="text-[15px] text-foreground">{x.nombre}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="pasos" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="w-full max-w-[1040px]">
                    <button onClick={() => { setAgente(null); setPromptCopiado(false); }} className="flex items-center gap-1.5 text-sm text-foreground/70 hover:text-foreground">
                      <ArrowLeft className="h-4 w-4" /> Cambiar de agente
                    </button>
                    <div className="mt-5 flex items-center gap-3">
                      <img src={AG.logo} alt="" className={`h-8 w-8${logoOscuro(AG.logo)}`} />
                      <h2 className="text-[28px] font-normal leading-tight text-foreground">Publícala con {AG.nombre}</h2>
                    </div>
                    <div className="mt-8 grid gap-4 md:grid-cols-3">
                      {/* 1 · Descarga tu zip */}
                      <div className="flex flex-col rounded-2xl border border-solid border-[#E5E7EB] bg-card p-5">
                        <p className="text-sm text-foreground"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] text-white">1</span>Descarga tu zip</p>
                        <div className="my-6 flex flex-1 items-center justify-center">
                          <div className="flex w-[78%] items-center gap-3 rounded-xl border border-solid border-[#E5E7EB] bg-white px-4 py-3">
                            <span className="rounded-md bg-black px-2 py-1 text-[11px] text-white">.zip</span>
                            <span className="truncate text-sm text-foreground">{nombreArchivo}.zip</span>
                          </div>
                        </div>
                        <button onClick={descargarZip} className="flex h-11 items-center justify-center gap-2 rounded-full bg-black text-sm text-white"><Download className="h-4 w-4" /> Descargar zip</button>
                      </div>
                      {/* 2 · Súbelo a tu agente */}
                      <div className="flex flex-col rounded-2xl border border-solid border-[#E5E7EB] bg-card p-5">
                        <p className="text-sm text-foreground"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] text-white">2</span>Súbelo a {AG.nombre}</p>
                        <div className="my-6 flex flex-1 items-center justify-center">
                          <div className="w-[88%] rounded-[18px] border border-solid border-[#E5E7EB] bg-white p-3">
                            <div className="flex items-center gap-2"><img src={AG.logo} alt="" className={`h-4 w-4${logoOscuro(AG.logo)}`} /><span className="text-xs text-foreground/60">{AG.nombre}</span></div>
                            <div className="mt-3 flex items-center gap-2 rounded-lg bg-muted px-2.5 py-2">
                              <span className="rounded bg-black px-1.5 py-0.5 text-[10px] text-white">.zip</span>
                              <span className="truncate text-xs text-foreground">{nombreArchivo}.zip</span>
                            </div>
                            <div className="mt-3 flex justify-end"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-white"><ArrowUp className="h-3.5 w-3.5" /></span></div>
                          </div>
                        </div>
                        <a href={AG.url} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-full border border-solid border-[#E5E7EB] text-sm text-foreground hover:bg-muted">Abrir {AG.nombre}</a>
                      </div>
                      {/* 3 · Pega este prompt */}
                      <div className="flex flex-col rounded-2xl border border-solid border-[#E5E7EB] bg-card p-5">
                        <p className="text-sm text-foreground"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] text-white">3</span>Pega este prompt</p>
                        <div className="my-6 flex-1"><CodigoConDesvanecido texto={prompt} mono={false} altoMax={150} /></div>
                        <button
                          onClick={() => { navigator.clipboard?.writeText(prompt); setPromptCopiado(true); setTimeout(() => setPromptCopiado(false), 2000); }}
                          className="flex h-11 items-center justify-center gap-2 rounded-full bg-black text-sm text-white"
                        >
                          <Copy className="h-4 w-4" /> {promptCopiado ? "¡Copiado!" : "Copiar prompt"}
                        </button>
                      </div>
                    </div>
                    <p className="mt-6 text-center text-sm text-foreground/70">
                      ¿Tu IA todavía no está conectada a Miiles? <a href="/conecta-tu-ia" target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">Conéctala aquí</a>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        );
      })()}
    </div>
    </MarcaCtx.Provider>
  );
}

/** Una miniatura del dock: su tamaño depende de qué tan cerca está el mouse, con resorte (como el dock de Mac). */
function ItemDock({ raton, className, style, children }: { raton: MotionValue<number>; className?: string; style?: CSSProperties; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const distancia = useTransform(raton, (x) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? x - (r.left + r.width / 2) : Infinity;
  });
  const anchoObj = useTransform(distancia, [-140, 0, 140], [56, 104, 56]);
  const ancho = useSpring(anchoObj, { mass: 0.1, stiffness: 170, damping: 13 });
  const alto = useTransform(ancho, (w) => w * 0.58);
  return (
    <motion.div ref={ref} className={className} style={{ ...style, width: ancho, height: alto }}>
      {children}
    </motion.div>
  );
}

/** Plantilla que todavía no está partida en secciones: entra completa, en vivo, como una sola hoja. */
function paginaCompleta(t: StudioTemplate): Seccion {
  return {
    id: `pagina-${t.slug}`, tipo: "Portada", plantilla: t.title, nombre: `${t.title} · página completa`, titulo: "", texto: "", fuente: "",
    img: t.thumbnail_url ?? undefined,
    render: () => (
      // Alto de varias pantallas para recorrerla con el scroll del lienzo.
      <iframe src={t.preview_url ?? ""} title={t.title} style={{ width: "100%", height: "calc(56.25cqw * 6)", border: 0, display: "block", background: "#fff" }} />
    ),
  };
}

/** Tarjeta de plantilla: la miniatura y, al pasar el cursor, su video de vista previa (el mismo de Estudio). */
function TarjetaPlantilla({ nombre, detalle, plantilla, alElegir, respaldo, sinTexto = false }: { nombre: string; detalle: string; plantilla: StudioTemplate | null; alElegir: () => void; respaldo?: React.ReactNode; sinTexto?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [encima, setEncima] = useState(false);
  const entrar = () => { setEncima(true); const v = video.current; if (v) { v.currentTime = 0; v.play().catch(() => undefined); } };
  const salir = () => { setEncima(false); video.current?.pause(); };
  return (
    <button onClick={alElegir} onMouseEnter={entrar} onMouseLeave={salir} onFocus={entrar} onBlur={salir} aria-label={nombre} title={sinTexto ? nombre : undefined} className="group flex w-full flex-col text-left">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-solid border-[#E5E7EB] bg-white">
        {plantilla?.thumbnail_url ? (
          <img src={plantilla.thumbnail_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top" />
        ) : (
          <div className="pointer-events-none absolute inset-x-0 top-0">{respaldo}</div>
        )}
        {plantilla?.preview_video_url && (
          <video ref={video} muted loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300" style={{ opacity: encima ? 1 : 0 }}>
            {plantilla.preview_video_webm_url && <source src={plantilla.preview_video_webm_url} type="video/webm" />}
            <source src={plantilla.preview_video_url} type="video/mp4" />
          </video>
        )}
      </div>
      {!sinTexto && <p className="mt-3 text-[15px] text-foreground">{nombre}</p>}
      {!sinTexto && <p className="text-xs font-light text-muted-foreground">{detalle}</p>}
    </button>
  );
}

/** Cómo se ve una hoja en la demostración: su captura si es de plantilla, o la sección dibujada. */
function VistaHoja({ h, color, fuente }: { h: Hoja | null; color: string; fuente: string }) {
  if (!h) return <div className="flex h-full w-full items-center justify-center bg-white text-sm text-muted-foreground">Siguiente sección</div>;
  if (h.s.img) return <img src={h.s.img} alt="" className="h-full w-full object-cover object-top" draggable={false} />;
  return <div className="pointer-events-none h-full w-full overflow-hidden bg-white"><Bloque h={h} color={color} fuente={fuente} movil={false} /></div>;
}

/**
 * Demostración de la transición elegida («cómo entra»), sobre el lienzo:
 *  - Normal: scroll normal; la página sube y aparece la siguiente.
 *  - Se encima: esta se queda quieta y la siguiente sube encima.
 *  - Desvanecer: esta se queda y se desvanece; aparece la siguiente.
 *  - Se revela: esta queda fija (parallax fijo) y la anterior sube descubriéndola.
 * Si no hay siguiente, se usa una en blanco.
 */
function DemoTransicion({ tipo, actual, siguiente, anterior, color, fuente }: { tipo: Transicion; actual: Hoja; siguiente: Hoja | null; anterior: Hoja | null; color: string; fuente: string }) {
  const EASE = [0.65, 0, 0.35, 1] as const;
  const t = { duration: 1.3, delay: 0.5, ease: EASE };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 z-30 overflow-hidden bg-white">
      {tipo === "normal" && (
        <motion.div className="absolute inset-0" initial={{ y: "0%" }} animate={{ y: "-100%" }} transition={t}>
          <div className="absolute inset-x-0 top-0 h-full"><VistaHoja h={actual} color={color} fuente={fuente} /></div>
          <div className="absolute inset-x-0 top-full h-full"><VistaHoja h={siguiente} color={color} fuente={fuente} /></div>
        </motion.div>
      )}
      {tipo === "encima" && (
        <>
          <div className="absolute inset-0"><VistaHoja h={actual} color={color} fuente={fuente} /></div>
          <motion.div className="absolute inset-0" initial={{ y: "100%" }} animate={{ y: "0%" }} transition={t}><VistaHoja h={siguiente} color={color} fuente={fuente} /></motion.div>
        </>
      )}
      {tipo === "desvanecer" && (
        <>
          <motion.div className="absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ ...t, duration: 0.8 }}><VistaHoja h={actual} color={color} fuente={fuente} /></motion.div>
          <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...t, delay: 1.1, duration: 0.8 }}><VistaHoja h={siguiente} color={color} fuente={fuente} /></motion.div>
        </>
      )}
      {tipo === "revelar" && (
        <>
          <div className="absolute inset-0"><VistaHoja h={actual} color={color} fuente={fuente} /></div>
          <motion.div className="absolute inset-0" initial={{ y: "0%" }} animate={{ y: "-100%" }} transition={t}><VistaHoja h={anterior} color={color} fuente={fuente} /></motion.div>
        </>
      )}
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-[11px] text-white">{TRANSICIONES.find((x) => x.id === tipo)?.label}</span>
    </motion.div>
  );
}

/** Color de un degradado en una posición (para la parada nueva que se agrega con un clic). */
function colorEnDegradado(ps: { color: string; pos: number }[], pos: number) {
  const o = [...ps].sort((a, b) => a.pos - b.pos);
  const d = o.findIndex((x) => x.pos >= pos);
  if (d <= 0) return (d === 0 ? o[0] : o[o.length - 1]).color;
  const a = o[d - 1], b = o[d], t = (pos - a.pos) / Math.max(1, b.pos - a.pos);
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = rgb(a.color), y = rgb(b.color);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/**
 * Editor de degradado tipo Figma: cada color es un círculo sobre la barra (modo claro: borde blanco con sombra;
 * modo oscuro: borde negro, sin sombra).
 * Se arrastra para moverlo (se guarda al soltar), un clic en la barra agrega un color y Borrar o Suprimir quita
 * el elegido (siempre quedan al menos 2). Con las flechas se mueve de 1 en 1 %.
 */
function EditorDegradado({ paradas, sel, onSel, onCambio }: { paradas: { color: string; pos: number }[]; sel: number; onSel: (i: number) => void; onCambio: (ps: { color: string; pos: number }[], elegida?: { color: string; pos: number }) => void }) {
  const barra = useRef<HTMLDivElement>(null);
  const [vivo, setVivo] = useState<{ color: string; pos: number }[] | null>(null);
  const arrastre = useRef<number | null>(null);
  const ps = vivo ?? paradas;
  const posDe = (x: number) => { const r = barra.current!.getBoundingClientRect(); return Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)); };
  const fondo = `linear-gradient(90deg, ${[...ps].sort((a, b) => a.pos - b.pos).map((p) => `${p.color} ${p.pos}%`).join(", ")})`;
  const quitar = (i: number) => { if (ps.length <= 2) return; onCambio(ps.filter((_, j) => j !== i)); onSel(Math.max(0, i - 1)); };
  const mover = (i: number, pos: number) => { const n = ps.map((x, j) => (j === i ? { ...x, pos } : x)); onCambio(n, n[i]); };
  return (
    <div className="flex-1 px-2.5">
      <div ref={barra}
        onPointerDown={(e) => { if (e.target !== e.currentTarget) return; const pos = posDe(e.clientX); const nueva = { color: colorEnDegradado(ps, pos), pos }; onCambio([...ps, nueva], nueva); }}
        className="relative h-6 cursor-copy rounded-[4px] border border-solid border-[#E5E7EB] dark:border-white/10" style={{ background: fondo }}>
        {ps.map((p, i) => (
          <button key={i} aria-label={`Color ${i + 1} en ${Math.round(p.pos)}%`} aria-pressed={sel === i}
            onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); arrastre.current = i; onSel(i); setVivo(ps); }}
            onPointerMove={(e) => { if (arrastre.current !== i || !vivo) return; const pos = posDe(e.clientX); setVivo(vivo.map((x, j) => (j === i ? { ...x, pos } : x))); }}
            onPointerUp={() => { if (arrastre.current === i && vivo) onCambio(vivo, vivo[i]); arrastre.current = null; setVivo(null); }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); quitar(i); }
              else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); mover(i, Math.max(0, Math.min(100, p.pos + (e.key === "ArrowLeft" ? -1 : 1)))); }
            }}
            className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-[3px] border-solid border-white shadow-[0_1px_4px_rgba(0,0,0,0.35)] outline-none active:cursor-grabbing dark:border-black dark:shadow-none ${sel === i ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""}`}
            style={{ left: `${p.pos}%`, background: p.color }} />
        ))}
      </div>
    </div>
  );
}

/** El logo de ChatGPT es negro: en modo oscuro se invierte para que se vea. */
const logoOscuro = (src: string) => (src.includes("chatgpt") ? " dark:invert" : "");

/**
 * Vista previa del código: al hacer scroll, se desvanece arriba y abajo cuando hay más código de ese lado
 * (la máscara va en el texto, no en la caja, para que el fondo gris quede entero).
 */
function CodigoConDesvanecido({ texto, mono = true, altoMax = 260 }: { texto: string; mono?: boolean; altoMax?: number }) {
  const ref = useRef<HTMLPreElement>(null);
  const [lados, setLados] = useState({ arriba: false, abajo: false });
  const medir = () => {
    const el = ref.current;
    if (!el) return;
    setLados({ arriba: el.scrollTop > 2, abajo: el.scrollTop + el.clientHeight < el.scrollHeight - 2 });
  };
  useEffect(() => { medir(); }, [texto]);
  const d = 40;
  const mascara = `linear-gradient(to bottom, ${lados.arriba ? "transparent" : "#000"} 0, #000 ${lados.arriba ? d : 0}px, #000 calc(100% - ${lados.abajo ? d : 0}px), ${lados.abajo ? "transparent" : "#000"} 100%)`;
  return (
    <div className="rounded-lg bg-muted px-3 py-2">
      <pre ref={ref} onScroll={medir} style={{ WebkitMaskImage: mascara, maskImage: mascara, maxHeight: altoMax }}
        className={`scrollbar-hide overflow-auto whitespace-pre-wrap py-1 leading-relaxed ${mono ? "break-all font-mono text-[10.5px] text-foreground/80" : "break-words font-sans text-[12px] text-foreground"}`}>{texto}</pre>
    </div>
  );
}

/** Agentes para publicar: el zip se sube a su chat y el prompt le dice qué hacer con Miiles. */
const AGENTES_PUBLICAR = [
  { id: "claude" as const, nombre: "Claude", logo: "/logos/claude.svg", url: "https://claude.ai/new" },
  { id: "chatgpt" as const, nombre: "ChatGPT", logo: "/logos/chatgpt.svg", url: "https://chatgpt.com/" },
  { id: "gemini" as const, nombre: "Gemini", logo: "/logos/gemini.svg", url: "https://gemini.google.com/app" },
];
/**
 * Prompt para que el agente publique en Miiles. Va paso por paso y a prueba de fallas: revisar el conector, leer el zip,
 * preguntar lo marcado con EDITAR, armar, guardar y confirmar que se guardó, y publicar solo con el visto bueno.
 * Si algo falla, que diga el paso y el error exacto (no que «ya quedó»).
 */
const promptPublicar = (agente: string, archivo: string) =>
  `Te adjunto ${archivo}.zip con el portafolio que armé en Miiles. Quiero que me ayudes a terminarlo y publicarlo en Miiles con el conector de Miiles, aquí en ${agente}.\n\n${PASOS_PAGINA}`;

/** Paso 3 de la intro: el input de Miiles; arriba los logotipos y se escribe a la IA de turno. */
const IAS_INTRO = [
  { nombre: "Claude", logo: "/logos/claude.svg" },
  { nombre: "ChatGPT", logo: "/logos/chatgpt.svg" },
  { nombre: "Gemini", logo: "/logos/gemini.svg" },
];
function PasoAgente() {
  const [ia, setIa] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIa((v) => (v + 1) % IAS_INTRO.length), 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex w-[86%] flex-col items-center gap-3">
      <div className="flex items-center gap-3">
        {IAS_INTRO.map((x, k) => (
          <motion.span
            key={x.nombre}
            animate={{ opacity: ia === k ? 1 : 0.35, scale: ia === k ? 1.08 : 1, y: ia === k ? -3 : 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-solid border-[#E5E7EB] bg-white dark:border-white/15 dark:bg-neutral-900"
          >
            <img src={x.logo} alt={x.nombre} className={`h-6 w-6${logoOscuro(x.logo)}`} draggable={false} />
          </motion.span>
        ))}
      </div>
      <div className="w-full rounded-[22px] border border-solid border-[#E5E7EB] bg-white px-4 pb-3 pt-3.5 dark:border-white/15 dark:bg-neutral-900">
        <div className="flex h-12 gap-1 text-[15px] text-neutral-400 dark:text-white/40">
          Publica mi portafolio con
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={ia} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="text-black dark:text-white">
              {IAS_INTRO[ia].nombre}
            </motion.span>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex h-8 items-center gap-1.5 rounded-full border border-solid border-black/10 px-3 text-[12px] text-neutral-500 dark:border-white/15 dark:text-white/60">
            <span className="rounded bg-black px-1 text-[9px] text-white dark:bg-white dark:text-black">.zip</span> miiles.zip
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-white dark:bg-white dark:text-black"><ArrowUp size={17} /></span>
        </div>
      </div>
    </div>
  );
}

/** Imágenes de la introducción: se cambian solas con un fundido. */
function IntroFade() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % 3), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <AnimatePresence initial={false}>
      <motion.img
        key={i}
        src={`/constructor-demo/intro/${i + 1}.jpg`}
        alt=""
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.1 }}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </AnimatePresence>
  );
}

/** Preview pequeño de la marca para la galería de ejemplos. */
/** Lista con scroll hacia abajo: se corta a la altura dada y se desvanece arriba o abajo cuando hay más. */
function ListaDesvanecida({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [lados, setLados] = useState({ arriba: false, abajo: false });
  const medir = () => {
    const el = ref.current;
    if (!el) return;
    setLados({ arriba: el.scrollTop > 2, abajo: el.scrollTop + el.clientHeight < el.scrollHeight - 2 });
  };
  useEffect(() => {
    medir();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  });
  const fade = 56;
  const mascara = `linear-gradient(to bottom, ${lados.arriba ? "transparent" : "#000"} 0, #000 ${lados.arriba ? fade : 0}px, #000 calc(100% - ${lados.abajo ? fade : 0}px), ${lados.abajo ? "transparent" : "#000"} 100%)`;
  return (
    <div ref={ref} onScroll={medir} className={`scrollbar-hide overflow-y-auto ${className}`} style={{ maskImage: mascara, WebkitMaskImage: mascara }}>
      {children}
    </div>
  );
}

/** Chips en una sola fila que se deslizan (rueda, trackpad o arrastrando). Las orillas se desvanecen solo del lado que tiene más. */
function CarruselChips({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [lados, setLados] = useState({ izq: false, der: false });
  const arrastre = useRef<{ x: number; scroll: number; movio: boolean } | null>(null);
  const medir = () => {
    const el = ref.current;
    if (!el) return;
    setLados({ izq: el.scrollLeft > 2, der: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  };
  useEffect(() => {
    medir();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    const rueda = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { el.scrollLeft += e.deltaY; e.preventDefault(); }
    };
    el.addEventListener("wheel", rueda, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", rueda); };
  }, []);
  const fade = 48;
  const mascara = `linear-gradient(to right, ${lados.izq ? "transparent" : "#000"} 0, #000 ${lados.izq ? fade : 0}px, #000 calc(100% - ${lados.der ? fade : 0}px), ${lados.der ? "transparent" : "#000"} 100%)`;
  return (
    <div
      ref={ref}
      onScroll={medir}
      onPointerDown={(e) => { if (e.pointerType === "mouse") arrastre.current = { x: e.clientX, scroll: ref.current?.scrollLeft ?? 0, movio: false }; }}
      onPointerMove={(e) => {
        const a = arrastre.current;
        if (!a || !ref.current) return;
        const dx = e.clientX - a.x;
        if (Math.abs(dx) > 4) a.movio = true;
        ref.current.scrollLeft = a.scroll - dx;
      }}
      onPointerUp={() => { setTimeout(() => (arrastre.current = null), 0); }}
      onPointerLeave={() => (arrastre.current = null)}
      onClickCapture={(e) => { if (arrastre.current?.movio) { e.stopPropagation(); e.preventDefault(); } }}
      className="scrollbar-hide flex select-none items-center gap-2 overflow-x-auto"
      style={{ maskImage: mascara, WebkitMaskImage: mascara, transition: "mask-image 0.2s" }}
    >
      {children}
    </div>
  );
}

/**
 * Vista previa animada del color (dos escenas en bucle, centrada):
 *  1 · «Aa» y una frase sobre el color principal, con los demás colores como una nube de cuadros arriba a la derecha.
 *  2 · Los cuadros se transforman en filas apiladas, cada una más corta, que van pasando hacia arriba en bucle
 *      (la de arriba se encoge y se va; entra una nueva abajo), con su nombre y hexadecimal.
 * El principal es el fondo; los siguientes (hasta 4) son los cuadros, en el orden en que se eligieron.
 * Las medidas salen de los diseños de Manuel (cuadro de 2000 × 1216), en porcentaje.
 */
type Rect = { x: number; y: number; w: number; h: number };
const ESCENAS_COLOR: Rect[][] = [
  // 1 · nube arriba a la derecha
  [{ x: 41.7, y: 0, w: 38.8, h: 41.7 }, { x: 61.1, y: 20.9, w: 19.4, h: 20.8 }, { x: 61.1, y: 41.7, w: 19.4, h: 20.9 }, { x: 80.5, y: 20.9, w: 19.5, h: 41.7 }],
  // 2 · filas
  [{ x: 6.2, y: 10, w: 87.5, h: 31.9 }, { x: 6.2, y: 41.9, w: 66.7, h: 23.6 }, { x: 6.2, y: 65.5, w: 43.8, h: 13.7 }, { x: 6.2, y: 79.2, w: 29, h: 10.8 }],
];
// Escena 1 según cuántos colores hay además del principal (diseños de Manuel). z = qué cuadro queda encima.
const NUBE_POR_N: Record<number, { r: Rect[]; z: number[] }> = {
  // Con 2 colores: un solo bloque arriba a la derecha (mitad del ancho, poco más de la mitad del alto).
  1: { r: [{ x: 50, y: 0, w: 50, h: 54.9 }], z: [1] },
  2: { r: [{ x: 41.7, y: 0, w: 38.8, h: 41.7 }, { x: 61.1, y: 20.9, w: 38.9, h: 41.7 }], z: [1, 2] },
  3: { r: [{ x: 41.7, y: 0, w: 38.8, h: 41.7 }, { x: 61.1, y: 20.9, w: 19.4, h: 20.8 }, { x: 61.1, y: 20.9, w: 38.9, h: 41.7 }], z: [1, 3, 2] },
  4: { r: ESCENAS_COLOR[0], z: [1, 3, 2, 2] },
};
/**
 * Reloj de la animación de colores. Vive en la página (no en la vista previa) para que la animación siga
 * corriendo cuando la vista previa cambia de lugar (del paso de color al centro y a la galería).
 * Si cambian los colores, espera a que dejen de cambiar y reinicia desde la escena 1.
 */
type CicloColores = { clave: string; escena: number; paso: number };
function useCicloColores(colores: string[]): CicloColores {
  const firma = colores.join(",");
  const n = Math.min(4, Math.max(0, colores.length - 1));
  const [clave, setClave] = useState(firma);
  const [escena, setEscena] = useState(0);
  // Escena 2: las filas van pasando hacia arriba en bucle; «paso» cuenta cuántas veces han rotado.
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setClave(firma), 350);
    return () => clearTimeout(t);
  }, [firma]);
  useEffect(() => { setEscena(0); setPaso(0); }, [clave]);
  useEffect(() => {
    if (escena === 0) {
      // Con 1 o 2 colores en total solo existe la escena 1.
      if (n < 2) return;
      const t = setTimeout(() => setEscena(1), 2600);
      return () => clearTimeout(t);
    }
    if (n < 2) { setEscena(0); return; }
    // Espera a que las filas se acomoden, luego dos vueltas completas y vuelve al inicio.
    let k = 0;
    let iv: ReturnType<typeof setInterval> | undefined;
    let fin: ReturnType<typeof setTimeout> | undefined;
    const arranque = setTimeout(() => {
      iv = setInterval(() => {
        k += 1;
        setPaso((p) => p + 1);
        if (k >= n * 2) { clearInterval(iv); fin = setTimeout(() => setEscena(0), 900); }
      }, 620);
    }, 1100);
    return () => { clearTimeout(arranque); if (iv) clearInterval(iv); if (fin) clearTimeout(fin); };
  }, [escena, n, clave]);
  return { clave, escena, paso };
}
/** La vista previa: se desvanece y reinicia cuando cambian los colores. Con layoutId viaja entre pantallas. */
function PreviewColores({ colores, fuente, ciclo, layoutId, className = "" }: { colores: string[]; fuente: string; ciclo: CicloColores; layoutId?: string; className?: string }) {
  return (
    <motion.div layoutId={layoutId} className={`w-full ${className}`} transition={{ layout: { duration: 0.75, ease: [0.65, 0, 0.35, 1] } }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={ciclo.clave} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <AnimacionColores colores={colores} fuente={fuente} escena={ciclo.escena} paso={ciclo.paso} />
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
function AnimacionColores({ colores, fuente, escena, paso }: { colores: string[]; fuente: string; escena: number; paso: number }) {
  const principal = colores[0] ?? "#4059F1";
  const cuadros = colores.slice(1, 5);
  const n = cuadros.length;
  const vuelta = n ? Math.floor(paso / n) : 0;
  const filas = ESCENAS_COLOR[1];
  // Qué cuadro va en cada lugar: en las escenas 1 y 2 cada color tiene su lugar fijo; en la 3 rotan.
  const piezas = cuadros.map((_, s) => {
    if (escena === 0) return { c: s, slot: s, key: `${s}-${vuelta}` };
    const c = (s + paso) % n;
    return { c, slot: s, key: `${c}-${Math.floor((s + paso) / n)}` };
  });
  const tinta = contraste(principal);
  return (
    <div>
      <div className="relative aspect-[2000/1216] w-full overflow-hidden rounded-2xl" style={{ background: principal, containerType: "size", transition: "background 0.4s" }}>
        <AnimatePresence initial={false}>
          {piezas.map(({ c, slot, key }) => {
            const hex = cuadros[c];
            const r = escena === 0 ? (NUBE_POR_N[n] ?? NUBE_POR_N[4]).r[slot] : ESCENAS_COLOR[escena][slot];
            const ultima = filas[n - 1];
            const primera = filas[0];
            return (
              <motion.div
                key={key}
                className="absolute overflow-hidden"
                initial={escena === 1 ? { left: `${ultima.x}%`, top: `${ultima.y + ultima.h}%`, width: "2%", height: "0%", backgroundColor: hex } : false}
                animate={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, backgroundColor: hex }}
                exit={{ left: `${primera.x}%`, top: `${primera.y}%`, width: "1.6%", height: "1.6%", opacity: 0, transition: { duration: 0.5, ease: [0.65, 0, 0.35, 1], opacity: { delay: 0.42, duration: 0.08 } } }}
                transition={escena === 1 ? { duration: 0.5, ease: [0.65, 0, 0.35, 1] } : { duration: 0.9, ease: [0.65, 0, 0.35, 1], delay: (n - 1 - slot) * 0.05 }}
                style={{ zIndex: escena === 1 ? 2 : (NUBE_POR_N[n] ?? NUBE_POR_N[4]).z[slot] }}
              >
                {/* Nombre y hexadecimal de cada fila; el tamaño sigue a la altura de la fila. */}
                <motion.div
                  className="absolute left-[2.2%] top-[7%] whitespace-nowrap leading-[1.1]"
                  initial={false}
                  animate={{ opacity: escena === 1 ? 1 : 0, fontSize: `${Math.max(1.4, r.h * 0.13)}cqh` }}
                  transition={{ duration: 0.4 }}
                  style={{ color: contraste(hex) }}
                >
                  <p>{nombreColor(hex)}</p>
                  <p className="uppercase">{hex}</p>
                </motion.div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <motion.div
          className="pointer-events-none absolute inset-0 z-10"
          initial={false}
          animate={{ opacity: escena === 0 ? 1 : 0, y: escena === 0 ? 0 : 12 }}
          transition={{ duration: 0.5, delay: escena === 0 ? 0.35 : 0 }}
          style={{ color: tinta }}
        >
          <span className="absolute leading-none" style={{ fontFamily: fuente, fontSize: "44cqh", left: "7%", bottom: "12%" }}>Aa</span>
          <span className="absolute leading-[1.05]" style={{ fontFamily: fuente, fontSize: "3.4cqh", left: "61%", top: "74%", width: "36%" }}>
            Cada video empieza con una idea y termina en una historia que la gente quiere ver, compartir y comprar.
          </span>
        </motion.div>
      </div>
    </div>
  );
}

function MarcaMini({ color, fuente, nombre, texto }: { color: string; fuente: string; nombre: string; texto: string }) {
  return (
    <div
      className="h-full w-full overflow-hidden rounded-md"
      style={{ background: color, color: contraste(color), containerType: "inline-size" } as CSSProperties}
    >
      <div className="flex h-full flex-col justify-between px-[4.5cqw] py-[3.6cqw]">
        <p style={{ fontFamily: fuente }} className="max-w-[72%] text-[5.4cqw] leading-[1.15]">{texto}</p>
        <p style={{ fontFamily: fuente }} className="text-[18cqw] leading-[0.8] tracking-tight">{nombre}</p>
      </div>
    </div>
  );
}

/** La página completa: "se encima" = la sección anterior se queda fija y la nueva sube encima. */
/** Vista previa como página propia: arriba «Volver» y el cambio entre computadora y celular. */
function VistaPrevia({ hojas, smooth, movil: movilInicial, color, fuente, onClose }: { hojas: Hoja[]; smooth: boolean; movil: boolean; color: string; fuente: string; onClose: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const [movil, setMovil] = useState(movilInicial);
  const marca = useContext(MarcaCtx);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  useEffect(() => {
    const el = caja.current; if (!el || !smooth) return;
    let meta = el.scrollTop, raf = 0;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); meta = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, meta + e.deltaY)); };
    const tick = () => { el.scrollTop += (meta - el.scrollTop) * 0.09; raf = requestAnimationFrame(tick); };
    el.addEventListener("wheel", onWheel, { passive: false }); raf = requestAnimationFrame(tick);
    return () => { el.removeEventListener("wheel", onWheel); cancelAnimationFrame(raf); };
  }, [smooth]);
  const [vistos, setVistos] = useState<Set<string>>(new Set());
  useEffect(() => {
    const el = caja.current; if (!el) return;
    const io = new IntersectionObserver((es) => setVistos((v) => { const s2 = new Set(v); es.forEach((e) => e.isIntersecting && s2.add((e.target as HTMLElement).dataset.uid!)); return s2; }), { root: el, threshold: 0.25 });
    el.querySelectorAll("[data-uid]").forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, [hojas]);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="fixed inset-0 z-50 flex flex-col bg-[#F5F5F7]">
      <header className="relative flex h-16 shrink-0 items-center justify-between border-b border-solid border-[#E5E7EB] bg-white px-6">
        <button onClick={onClose} className="flex h-10 items-center gap-2 rounded-full px-3 text-sm hover:bg-muted"><ArrowLeft className="h-4 w-4" /> Volver</button>
        <p className="absolute left-1/2 -translate-x-1/2 text-sm font-light text-muted-foreground">Vista previa</p>
        <div className="flex rounded-full border border-solid border-[#E5E7EB] bg-card p-1">
          {([[false, Monitor, "Computadora"], [true, Smartphone, "Celular"]] as const).map(([v, I, l]) => (
            <button key={l} onClick={() => setMovil(v)} aria-label={l} title={l} aria-pressed={movil === v} className={`flex h-8 w-9 items-center justify-center rounded-full transition-colors ${movil === v ? "bg-black text-white" : "text-muted-foreground"}`}><I className="h-4 w-4" /></button>
          ))}
        </div>
      </header>
      <div ref={caja} className={`scrollbar-hide relative mx-auto min-h-0 overflow-y-auto bg-white ${movil ? "my-6 aspect-[9/16] h-[calc(100%-3rem)] rounded-[28px] border border-solid border-[#E5E7EB]" : "w-full flex-1"}`}>
        {hojas.map((h, i) => {
          const fijo = hojas[i + 1]?.transicion === "encima";
          const fade = h.transicion === "desvanecer";
          return (
            <div key={h.uid} data-uid={h.uid} className={`${fijo ? "sticky top-0" : "relative"} w-full bg-white`} style={{ zIndex: i + 1, opacity: fade && !vistos.has(h.uid) ? 0 : 1, transition: "opacity .9s ease" }}>
              {(() => {
                const viva = vivaDe(h.s.id);
                return viva
                  ? <PlantillaViva movil={movil} carpeta={viva.carpeta} selector={viva.selector} alto={viva.alto} inicial={{ titulo: viva.titulo, texto: "" }} omitir={viva.omitir} tituloSel={viva.tituloSel} colores={h.colores} color={color.match(/#[0-9a-f]{6}/i)?.[0]} secundarios={marca?.colores.slice(1) ?? []} fuente={fuente} fuenteGoogle={FUENTES_GOOGLE.find((g) => g[1] === fuente && SOLO_GOOGLE.includes(g[0]))?.[0]} hoja={{ t: h.t, x: h.x, campos: h.campos }} />
                  : <ModoAnimado.Provider value="scroll"><Bloque h={h} color={color} fuente={fuente} movil={movil} /></ModoAnimado.Provider>;
              })()}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

/**
 * Ícono de una transición de entrada: un escenario cuadrado con dos bloques (la sección anterior y la nueva).
 * Quieto muestra el momento intermedio; al pasar el cursor sobre la tarjeta (group/tr) reproduce el movimiento.
 */
function IconoTransicion({ tipo, activa = false }: { tipo: Transicion; activa?: boolean }) {
  // Elegida: la tarjeta va en negro (blanco en modo oscuro), así que el ícono se dibuja con el color contrario.
  const viejo = `absolute inset-0 rounded-[3px] border-[1.5px] border-solid ${activa ? "border-white/70 bg-black dark:border-black/70 dark:bg-white" : "border-foreground/70 bg-card"}`;
  const nuevo = `absolute inset-0 rounded-[3px] border-[1.5px] border-solid ${activa ? "border-white bg-white/25 dark:border-black dark:bg-black/20" : "border-[#4059F1] bg-[#4059F1]/15"}`;
  return (
    <span className="relative block h-12 w-12 overflow-hidden rounded-[4px]">
      <style>{`
        @keyframes miiles-tr-encima { 0%, 15% { transform: translateY(100%) } 60%, 100% { transform: translateY(0) } }
        @keyframes miiles-tr-fade-viejo { 0%, 15% { opacity: 1 } 45%, 100% { opacity: 0 } }
        @keyframes miiles-tr-fade-nuevo { 0%, 45% { opacity: 0 } 80%, 100% { opacity: 1 } }
        @keyframes miiles-tr-revelar { 0%, 15% { transform: translateY(0) } 60%, 100% { transform: translateY(-100%) } }
      `}</style>
      {tipo === "normal" && (
        <span className={`absolute inset-0 rounded-[3px] border-[1.5px] border-solid ${activa ? "border-white/50 dark:border-black/40" : "border-foreground/30"}`}>
          <span className="absolute left-1/2 top-1/2 h-[1.5px] w-[130%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-[#EF4444]" />
        </span>
      )}
      {tipo === "encima" && (
        <>
          <span className={viejo} />
          <span className={`${nuevo} translate-y-[45%] group-hover/tr:[animation:miiles-tr-encima_1.8s_cubic-bezier(.65,0,.35,1)_infinite]`} />
        </>
      )}
      {tipo === "desvanecer" && (
        <>
          <span className={`${viejo} opacity-40 group-hover/tr:[animation:miiles-tr-fade-viejo_1.8s_ease-in-out_infinite]`} />
          <span className={`${nuevo} opacity-60 group-hover/tr:[animation:miiles-tr-fade-nuevo_1.8s_ease-in-out_infinite]`} />
        </>
      )}
      {tipo === "revelar" && (
        <>
          <span className={nuevo} />
          <span className={`${viejo} -translate-y-[45%] group-hover/tr:[animation:miiles-tr-revelar_1.8s_cubic-bezier(.65,0,.35,1)_infinite]`} />
        </>
      )}
    </span>
  );
}
