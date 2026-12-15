/*
  Kit para diseñar secciones del constructor de Miiles.
  Cada sección vive en su propio archivo dentro de esta carpeta y exporta por defecto un objeto `SeccionWire`.
  El constructor las carga solas (no hay que registrar nada en otro archivo).
  Lee INSTRUCCIONES.md antes de empezar.
*/
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Dónde se está dibujando la sección:
 * - "scroll": el lienzo del constructor y la vista previa. La animación sigue al scroll, con smooth scroll.
 * - "auto": se reproduce sola, en bucle (para usos sin scroll).
 * - false: miniaturas (dock de hojas y panel de secciones). Quietas, en un cuadro representativo.
 */
export type Modo = false | "auto" | "scroll";
export const ModoAnimado = createContext<Modo>(false);
export const useModoAnimado = () => useContext(ModoAnimado);

export type Tipo = "Portada" | "Sobre mí" | "Números" | "Marcas" | "Trabajos" | "Nichos" | "Precios" | "Testimonios" | "Llamado" | "Preguntas" | "Contacto";

/** Lo que el usuario eligió en los pasos (llega solo dentro del constructor). */
export type Marca = {
  colores: string[]; // [0] principal, [1] secundario, [2] terciario, [3] cuarto, [4] quinto
  nichos: string[];
  medio: "telefono" | "correo" | "ambos";
  telefono: string;
  correo: string;
  redes: { canal: string; valor: string }[];
};

/** Lo que recibe `render`. */
export type Ctx = {
  c: string; // color principal (también está en m.colores[0])
  f: string; // tipografía elegida (familia CSS lista para fontFamily)
  t: string; // título que el usuario escribió para esta sección
  x: string; // texto que el usuario escribió para esta sección
  movil: boolean; // true = se está viendo en celular
  m?: Marca; // la marca completa (puede faltar fuera del constructor: entonces todo se ve en grises)
  campos?: Record<string, string>; // lo que el usuario escribió en los campos propios de la sección
};

/** Un texto editable de la sección. Aparece en el panel «Editar» del constructor. */
export type Campo = {
  id: string;
  label: string; // cómo se llama en el editor
  tipo: "linea" | "parrafo" | "lista"; // lista = un renglón por elemento
  ayuda?: string;
  defecto: string; // lo que se ve si el usuario no escribe nada
};

export type SeccionWire = {
  id: string; // único, empieza con "w-": "w-portada-centrada"
  tipo: Tipo;
  plantilla: "Miiles";
  nombre: string; // cómo se llama en el panel de secciones
  titulo: string; // título por defecto
  texto: string; // texto por defecto ("" si no lleva)
  fuente: string; // tipografía por defecto si el usuario no eligió ("" = la del sistema)
  render: (k: Ctx) => ReactNode;
  /** Todos los textos que se pueden editar (menos imágenes). Si no los pones, el editor usa título y texto. */
  campos?: Campo[];
};

/** Lee un campo: lo que escribió el usuario o, si está vacío, su valor por defecto. */
export const campo = (k: Ctx, c: Campo) => (k.campos?.[c.id]?.trim() ? k.campos[c.id] : c.defecto);

/** Medidas relativas al ancho de la sección (como vw, pero de la sección): t(4) = 4% del ancho. */
export const t = (cqw: number) => `${cqw}cqw`;

/** Estilo base de toda sección: ancho completo, sin desbordes, fondo blanco. */
export const base: CSSProperties = { width: "100%", position: "relative", overflow: "hidden", background: "#fff", color: "#111" };

/** Grises del wireframe: se usan cuando la marca no tiene ese color. */
export const GRISES = { fondo: "#F4F4F5", bloque: "#E4E4E7", linea: "#D4D4D8", tinta: "#111111", suave: "#71717A" };

/** Negro o blanco, lo que se lea mejor sobre ese color. */
export const contraste = (hex: string) => {
  const c = (hex.match(/#[0-9a-f]{6}/i)?.[0] ?? "#111111").replace("#", "");
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#FFFFFF";
};

/** Mezcla un color con blanco (a = cuánto color queda: 0.15 = muy suave). */
export const suave = (hex: string, a = 0.15) => `color-mix(in srgb, ${hex} ${Math.round(a * 100)}%, white)`;

/**
 * Los colores de la marca por rol, con gris de respaldo.
 * Sin marca todo sale gris (wireframe); con marca, cada rol toma su color.
 */
export function roles(k: Ctx) {
  const col = k.m?.colores ?? [];
  const principal = col[0] ?? k.c ?? GRISES.tinta;
  return {
    principal, //           botones, acentos, títulos destacados
    secundario: col[1] ?? GRISES.bloque, //  fondos de bloques y tarjetas
    terciario: col[2] ?? GRISES.linea, //    detalles: etiquetas, subrayados, íconos
    cuarto: col[3] ?? GRISES.fondo, //       fondo general de la sección
    quinto: col[4] ?? GRISES.suave, //       un acento extra (opcional)
    tinta: GRISES.tinta,
    sobre: (hex: string) => contraste(hex), // color de texto encima de un color
  };
}

/** Un rectángulo gris de relleno (en lugar de foto o video). */
export const Bloque = ({ style, color = GRISES.bloque }: { style?: CSSProperties; color?: string }) => (
  <div style={{ background: color, width: "100%", height: "100%", ...style }} />
);

/** Busca el contenedor que hace scroll (el centro del constructor, la vista previa o la ventana). */
function contenedorScroll(el: HTMLElement | null): HTMLElement | Window {
  let p = el?.parentElement ?? null;
  while (p) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight) return p;
    p = p.parentElement;
  }
  return window;
}

/**
 * Progreso (0 a 1) de una sección animada.
 * - Vista previa ("scroll"): sale del scroll, con smooth scroll. Si `animado` es true, pon `ref` en un contenedor
 *   alto (`escenas` pantallas) con la escena en `position: sticky; top: 0` adentro.
 * - Lienzo del constructor ("auto"): se reproduce sola con el tiempo (`msPorEscena` por escena), en bucle.
 * - Miniaturas (false): quieta, en un cuadro representativo.
 * Así la vista previa es el código mismo: no hace falta guardar videos ni imágenes.
 */
/**
 * Qué tan rápido alcanza la animación al scroll en cada cuadro (1 = pegada al scroll).
 * Alto a propósito: con un valor bajo la animación se queda atrás y sigue moviéndose cuando ya soltaste,
 * y eso se siente forzado. Así va a la velocidad de tu mano y solo se suavizan los saltos de la rueda.
 */
const SUAVIDAD = 0.35;
export function useProgreso(escenas: number, msPorEscena = 2600) {
  const modo = useModoAnimado();
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  // Alto de la ventana donde se ve (el lienzo o la pantalla): la escena lo ocupa completo, como un 100vh.
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    const el = ref.current;
    let raf = 0;
    if (!modo) { setP(0.5 / escenas); return; } // miniatura: quieta, a mitad de la primera escena
    if (modo === "scroll") {
      // Smooth scroll: el progreso no salta con cada giro de la rueda; persigue al scroll con suavidad (como Lenis).
      const sc = contenedorScroll(el);
      let meta = 0, actual = -1;
      const medir = () => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const top = sc === window ? 0 : (sc as HTMLElement).getBoundingClientRect().top;
        const visible = sc === window ? window.innerHeight : (sc as HTMLElement).clientHeight;
        setAlto((a) => (Math.abs(a - visible) > 1 ? visible : a));
        const escena = el.firstElementChild?.getBoundingClientRect().height ?? visible;
        const recorrido = Math.max(1, r.height - Math.min(visible, escena));
        meta = Math.min(0.9999, Math.max(0, (top - r.top) / recorrido));
      };
      const tick = () => {
        medir();
        if (actual < 0) actual = meta;
        const sig = actual + (meta - actual) * SUAVIDAD;
        const antes = actual;
        actual = Math.abs(meta - sig) < 0.0002 ? meta : sig;
        if (actual !== antes) setP(actual); // quieto = sin volver a dibujar
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
    // Lienzo: se reproduce sola, en bucle, mientras se ve en pantalla.
    let visible = false, inicio = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (el) io.observe(el);
    const total = escenas * msPorEscena;
    const tick = (now: number) => {
      if (!inicio) inicio = now;
      if (visible) setP(((now - inicio) % total) / total);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [modo, escenas, msPorEscena]);
  // `animado` = true solo con scroll: ahí la sección mide varias pantallas y la escena va sticky.
  return { ref, p, animado: modo === "scroll", alto };
}

/** Curva suave entre a y b (0 antes de a, 1 después de b). */
export const suaveEntre = (a: number, b: number, x: number) => {
  const v = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return v * v * (3 - 2 * v);
};
