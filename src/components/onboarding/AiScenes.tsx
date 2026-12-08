import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Copy, Check, ArrowUp, Plus, FileCode2, Loader2, Heart, MessageCircle, Send, Plug } from "lucide-react";
import { STUDIO_COMPONENTS } from "@/lib/studioComponents";
import { pickLang } from "@/i18n";

/**
 * Escenas del tutorial después del Estudio, todas automáticas:
 *  4 · Elige una animación: componentes reales pasan en un cover flow, se detiene en uno, se van los
 *      de los lados y el que queda se encoge y vuela a su lugar en la escena del chat.
 *  5 · Pégala en tu IA: la elegida queda arriba, sube un chat, se escribe la frase, se copia
 *      el prompt de la tarjeta, se pega, la IA trabaja y la animación queda en un video.
 *  6 · Arriba salen los logotipos de Claude, ChatGPT y Gemini mientras el chat les escribe (se
 *      resalta el de turno); luego el chat se encoge como el Macbar y aparece «Conéctalo a través
 *      de MCP…»; al final queda el mensaje de cierre.
 * El chat es una sola caja que vive entre las escenas 5 y 6: cambia de tamaño y redondeo con
 * la curva del Macbar y su contenido sube desde el borde recortado, sin deformarse.
 * Se dibuja en un lienzo fijo (1100 px o 390 px) escalado, para que el cursor caiga exacto.
 */

const EASE = [0.22, 1, 0.36, 1] as const;
/** Pasan en un cover flow; se queda al centro y se elige la de CHOSEN. */
const PICK_SLUGS = ["carrusel-circular", "letras-elasticas", "abanico", "fotos-que-crecen", "rueda-inclinada", "pila-3d", "transicion-espiral", "cover-flow"];
const CHOSEN = 3;
const PICKS = PICK_SLUGS.map((slug) => STUDIO_COMPONENTS.find((c) => c.slug === slug)).filter(Boolean) as typeof STUDIO_COMPONENTS;
const chosen = PICKS[CHOSEN] ?? PICKS[0];
/** "Fotos que crecen" → "FotosQueCrecen.tsx", like the file the prompt asks to create. */
const chosenFile = chosen.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("") + ".tsx";

const PHRASE = {
  es: "Añade esta animación a mi video",
  en: "Add this animation to my video",
  pt: "Adicione esta animação ao meu vídeo",
  fr: "Ajoute cette animation à ma vidéo",
};
const ASSISTANTS = ["Claude", "ChatGPT", "Gemini"];
const LOGO_SRCS = ["/logos/claude.svg", "/logos/chatgpt.svg", "/logos/gemini.svg"];

/** Milliseconds since the scene started, refreshed often enough for typing and cursor moves. */
function useElapsed(key: number) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = performance.now();
    setT(0);
    let raf = 0;
    const tick = () => { setT(performance.now() - start); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key]);
  return t;
}

function Cursor({ x, y, show, press }: { x: number; y: number; show: boolean; press?: boolean }) {
  return (
    <motion.div
      className="absolute left-0 top-0 z-30 pointer-events-none"
      initial={false}
      animate={{ x: x - 4, y: y - 3, opacity: show ? 1 : 0, scale: press ? 0.82 : 1 }}
      transition={{ x: { duration: 0.55, ease: EASE }, y: { duration: 0.55, ease: EASE }, opacity: { duration: 0.2 }, scale: { duration: 0.12 } }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 3l16 8-8 2-6 7z" className="fill-[#111] stroke-white dark:fill-white dark:stroke-black" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </motion.div>
  );
}

export default function AiScenes({ stage, username }: { stage: number; username: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const t = useElapsed(stage);
  const { i18n } = useTranslation();

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mobile = box.w > 0 && box.w < 640;
  const VW = mobile ? 390 : 1100;
  const scale = box.w ? box.w / VW : 0;
  const VH = scale ? box.h / scale : 600;
  const phrase = pickLang(PHRASE, i18n.language);

  return (
    <div ref={frame} className="mx-auto max-w-[1100px] h-full overflow-hidden">
      {scale > 0 && (
        <div className="relative" style={{ width: VW, height: VH, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <LayoutGroup>
            {stage === 4 && <PickScene t={t} VW={VW} mobile={mobile} />}
            {stage === 5 && <PasteScene t={t} VW={VW} VH={VH} mobile={mobile} username={username} />}
            {stage === 6 && <AssistantsScene t={t} VW={VW} VH={VH} mobile={mobile} />}
          </LayoutGroup>
          {(stage === 5 || stage === 6) && <ChatBox stage={stage} t={t} VW={VW} VH={VH} mobile={mobile} phrase={phrase} />}
        </div>
      )}
    </div>
  );
}

function ComponentCard({ c, w, h, ring, play = true }: { c: (typeof STUDIO_COMPONENTS)[number]; w: number; h: number; ring?: boolean; play?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white ${ring ? "ring-2 ring-[#4059F1] ring-offset-2 dark:ring-offset-[#0f0f11]" : "ring-1 ring-black/[0.08] dark:ring-white/10"}`} style={{ width: w, height: h }}>
      {play ? (
        <video src={c.preview_video_url} poster={c.poster_url ?? undefined} autoPlay muted loop playsInline preload="auto" className="h-full w-full object-cover" />
      ) : (
        /* En el carrusel solo la portada: 8 videos a la vez traban la animación */
        <img src={c.poster_url ?? undefined} alt="" decoding="async" className="h-full w-full object-cover" />
      )}
    </div>
  );
}

/** Fetch early (while the person is still on Contacto) what the AI scenes show, so they start smooth. */
let preloaded: HTMLVideoElement | null = null;
export function preloadAiAssets() {
  if (preloaded || typeof window === "undefined") return;
  [...PICKS.map((c) => c.poster_url), ...LOGO_SRCS].forEach((src) => { if (src) { const img = new Image(); img.decoding = "async"; img.src = src; } });
  preloaded = document.createElement("video");
  preloaded.preload = "auto";
  preloaded.muted = true;
  preloaded.src = chosen.preview_video_url;
  preloaded.load();
}

/* 4 · Elige una animación: un cover flow de componentes que avanza, se detiene y se elige el del centro */
const STEP_AT = [600, 1400, 2200];   // momentos en que avanza una tarjeta
const STEP_MS = 520;
const SIDES_OUT_AT = 3100;   // se detiene, y luego se van las de los lados
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function PickScene({ t, VW, mobile }: { t: number; VW: number; mobile: boolean }) {
  const w = mobile ? 150 : 200;
  const h = Math.round((w * 16) / 9);
  const gap = mobile ? 92 : 165;
  const angle = 38;
  const n = PICKS.length;
  const cx = VW / 2;
  const top = 44;

  // posición continua: empieza en CHOSEN - pasos y termina con CHOSEN al centro
  const pos = CHOSEN - STEP_AT.length + STEP_AT.reduce((acc, at) => acc + easeOut((t - at) / STEP_MS), 0);
  const dist = (i: number) => {
    let d = (i - pos) % n;
    if (d < -n / 2) d += n;
    if (d >= n / 2) d -= n;
    return d;
  };

  const settled = t >= STEP_AT[STEP_AT.length - 1] + STEP_MS;
  const sidesGone = t >= SIDES_OUT_AT;

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ perspective: 1400, transformStyle: "preserve-3d" }}>
        {PICKS.map((c, i) => ({ c, i, d: dist(i) }))
          .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
          .map(({ c, i, d }) => {
            const a = Math.abs(d);
            if (a > 3) return null;
            const k = Math.min(1, a);
            const rot = -angle * Math.max(-1, Math.min(1, d));
            const z = a < 1 ? 100 - 200 * k : -a * 100;
            const sc = a < 1 ? 1.08 - 0.16 * k : 1 - a * 0.08;
            const op = a <= 1.5 ? 1 : Math.max(0, 1 - (a - 1.5) / 1.1);
            const isChosen = i === CHOSEN;
            const hide = sidesGone && !isChosen;
            return (
              <div
                key={c.slug}
                className="absolute"
                style={{ left: cx - w / 2, top, width: w, height: h, transform: `translateX(${d * gap}px) translateZ(${z}px) rotateY(${rot}deg) scale(${sc})` }}
              >
                <div style={{ opacity: hide ? 0 : op, transition: "opacity 450ms ease" }}>
                  {isChosen && settled ? (
                    <motion.div layoutId="picked-card" transition={{ duration: 0.7, ease: EASE }}><ComponentCard c={c} w={w} h={h} /></motion.div>
                  ) : (
                    <ComponentCard c={c} w={w} h={h} play={false} />
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </motion.div>
  );
}

/* La curva del Macbar (MorphNavbar): la caja cambia de tamaño y redondeo; el contenido sube recortado. */
const MORPH = "cubic-bezier(0.4, 0, 0.2, 1)";
const RISE = [0.65, 0, 0, 1] as const;

/* 5 · Pégala en tu IA: medidas compartidas por la escena (tarjeta, cursor) y el chat */
const PASTED_AT = 5000, SENT_AT = 6200, DONE_AT = 8600;
function pasteLayout(t: number, VW: number, VH: number, mobile: boolean) {
  const pasted = t >= PASTED_AT, sent = t >= SENT_AT;
  const w = mobile ? VW - 24 : 680;
  const h = pasted && !sent ? 158 : 112;
  const x = (VW - w) / 2;
  const top = VH - 16 - h;
  const cardH = Math.max(160, Math.min(mobile ? 240 : 300, VH - 16 - 158 - 40));
  const cardW = Math.round((cardH * 9) / 16);
  return { x, top, w, h, cardH, cardW, cardX: (VW - cardW) / 2, cardY: 12 };
}

/* 6 · Medidas de la escena final: logotipos, texto MCP y el chat ya pequeño, centrados */
const PER_AI_MS = 1400;   // cuánto se queda cada IA (Claude, ChatGPT, Gemini)
const SHRINK_AT = 300 + 3 * PER_AI_MS, LOGOS_AT = 150, OUT_AT = SHRINK_AT + 3400, FINAL_AT = OUT_AT + 300;
/** Which assistant the chat is talking to at time t (Claude, ChatGPT, Gemini). */
const assistantAt = (t: number) => Math.max(0, Math.min(ASSISTANTS.length - 1, Math.floor((t - 300) / PER_AI_MS)));
function assistLayout(VW: number, VH: number, mobile: boolean) {
  const tile = mobile ? 56 : 72;
  // Sube lo que ocupan las barras de arriba, para centrar respecto a toda la pantalla
  const lift = mobile ? 64 : 72;
  // Primero: logotipo + chat, centrados como grupo
  const blockA = tile + 32 + 112;
  const logoY = Math.max(16, (VH - blockA) / 2 - lift);
  const chatY = logoY + tile + 32;
  // Después: la frase de MCP + la pastilla, centradas como grupo
  const phraseH = mobile ? 96 : 104;
  const blockB = phraseH + 32 + 52;
  const phraseY = Math.max(16, (VH - blockB) / 2 - lift);
  const pillY = phraseY + phraseH + 32;
  return { tile, logoY, chatY, phraseH, phraseY, pillY };
}

function PasteScene({ t, VW, VH, mobile, username }: { t: number; VW: number; VH: number; mobile: boolean; username: string }) {
  const L = pasteLayout(t, VW, VH, mobile);
  const done = t >= DONE_AT;
  const copied = t >= 3700;
  const hoverCard = t >= 3100 && t < 4400;

  let target = { x: VW - 40, y: VH - 40 };
  if (t >= 2600) target = { x: L.cardX + L.cardW / 2, y: L.cardY + L.cardH / 2 };
  if (t >= 4200) target = { x: L.x + L.w / 2, y: L.top + 44 };
  if (t >= 5600) target = { x: L.x + L.w - 34, y: L.top + L.h - 30 };
  const pressing = (t >= 3600 && t < 3800) || (t >= 4900 && t < 5100) || (t >= 6100 && t < 6300);

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* La elegida, arriba; al terminar, ya dentro de un video */}
      <div className="absolute" style={{ left: L.cardX, top: L.cardY, width: L.cardW, height: L.cardH }}>
        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div key="card" layoutId="picked-card" className="relative" exit={{ opacity: 0, scale: 0.96 }}>
              <ComponentCard c={chosen} w={L.cardW} h={L.cardH} />
              <AnimatePresence>
                {hoverCard && (
                  <motion.span
                    className="absolute right-3 top-3 flex h-9 items-center gap-1.5 rounded-full bg-black dark:bg-white px-3 text-[13px] font-medium text-white dark:text-black"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    {copied ? "Copiado" : ""}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="reel"
              className="relative overflow-hidden rounded-[22px] bg-white ring-1 ring-black/10 dark:ring-white/15"
              style={{ width: L.cardW, height: L.cardH }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <video src={chosen.preview_video_url} poster={chosen.poster_url ?? undefined} autoPlay muted loop playsInline className="h-full w-full object-cover" />
              {/* Interfaz de reel: la animación ya vive en un video */}
              <div className="absolute right-2.5 bottom-12 flex flex-col items-center gap-3 text-black">
                <Heart size={18} /><MessageCircle size={18} /><Send size={18} />
              </div>
              <div className="absolute left-3 bottom-3 right-10 text-black">
                <p className="text-[12px] font-semibold truncate">@{username || "tunombre"}</p>
                <p className="text-[11px] truncate">Nueva colección</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Cursor x={target.x} y={target.y} show={t >= 2400 && t < 6500} press={pressing} />
    </motion.div>
  );
}

/* Contenido que sube desde el borde recortado, como las opciones del Macbar */
function Rise({ id, children, className = "" }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div key={id} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.6, ease: RISE }}>
        {children}
      </motion.div>
    </div>
  );
}

/* Cambia con desvanecimiento, sin moverse ni recortarse */
function Fade({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={id} className="inline-block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/* El chat: una sola caja para las escenas 5 y 6 */
function ChatBox({ stage, t, VW, VH, mobile, phrase }: { stage: number; t: number; VW: number; VH: number; mobile: boolean; phrase: string }) {
  let x: number, y: number, w: number, h: number, radius = 24;
  let mode: "paste" | "assist" | "mcp" = "paste";
  if (stage === 5) {
    const L = pasteLayout(t, VW, VH, mobile);
    ({ x, w, h } = L); y = L.top;
  } else {
    const A = assistLayout(VW, VH, mobile);
    if (t < SHRINK_AT) {
      mode = "assist";
      w = mobile ? VW - 64 : 460; h = 112; x = (VW - w) / 2; y = A.chatY;
    } else {
      mode = "mcp";
      w = mobile ? 190 : 210; h = 52; x = (VW - w) / 2; y = A.pillY; radius = 26;
    }
  }
  const gone = stage === 6 && t >= OUT_AT;
  const sending = stage === 5 && t >= 6100 && t < 6300;

  return (
    <motion.div
      className="absolute z-10 border border-black/[0.08] dark:border-white/10 bg-[#F7F7F8] dark:bg-[#1A1A1D] overflow-hidden"
      style={{
        left: x, top: y, width: w, height: h, borderRadius: radius,
        transition: `left 500ms ${MORPH}, top 500ms ${MORPH}, width 500ms ${MORPH}, height 500ms ${MORPH}, border-radius 500ms ${MORPH}`,
      }}
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: gone ? 0 : 1, y: gone ? 24 : 0 }}
      transition={{ duration: 0.6, ease: EASE, delay: gone ? 0 : 0.3 }}
    >
      {mode === "paste" && <PasteChat t={t} phrase={phrase} sending={sending} />}
      {mode === "assist" && <AssistChat t={t} />}
      {mode === "mcp" && (
        <Rise id="mcp" className="h-full">
          <div className="h-[50px] flex items-center justify-center gap-2 text-[14px] font-medium text-black dark:text-white">
            <Plug size={16} strokeWidth={1.8} /> Conectado por MCP
          </div>
        </Rise>
      )}
    </motion.div>
  );
}

function PasteChat({ t, phrase, sending }: { t: number; phrase: string; sending: boolean }) {
  const pasted = t >= PASTED_AT, sent = t >= SENT_AT, done = t >= DONE_AT;
  const typed = phrase.slice(0, Math.max(0, Math.min(phrase.length, Math.floor((t - 900) / 45))));
  const typing = t >= 900 && t < 900 + phrase.length * 45 + 300;
  const status = t < 7000 ? "Leyendo el componente" : t < 7700 ? "Creando la composición" : "Integrándola en tu video";
  return (
    <div className="h-full px-4 pt-3 pb-2.5 flex flex-col">
      <div className="flex-1 min-h-0">
        {!sent ? (
          <>
            {pasted && (
              <Rise id="chip" className="mb-2">
                <div className="inline-flex items-center gap-2.5 rounded-xl bg-white dark:bg-white/10 border border-black/[0.06] dark:border-white/10 px-3 py-2">
                  <FileCode2 size={18} className="text-black dark:text-white" strokeWidth={1.6} />
                  <span className="leading-tight">
                    <span className="block text-[13px] font-medium text-black dark:text-white">{chosenFile}</span>
                    <span className="block text-[11px] text-neutral-500 dark:text-white/50">Prompt de Miiles · 182 líneas</span>
                  </span>
                </div>
              </Rise>
            )}
            <p className={`text-[15px] ${typed ? "text-black dark:text-white" : "text-neutral-400 dark:text-white/40"}`}>
              {typed || "Escríbele a tu IA"}
              {typing && <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-black dark:bg-white animate-pulse" />}
            </p>
          </>
        ) : (
          <Rise id={done ? "done" : status}>
            <div className="flex items-center gap-2 pt-1 text-[15px]">
              {done ? <Check size={16} className="text-black dark:text-white" /> : <Loader2 size={16} className="animate-spin text-neutral-500 dark:text-white/50" />}
              <span className={done ? "text-black dark:text-white" : "text-neutral-500 dark:text-white/50"}>
                {done ? `Listo, ${chosen.title} ya está en tu video` : status}
              </span>
            </div>
          </Rise>
        )}
      </div>
      <ChatFooter sending={sending} />
    </div>
  );
}

function AssistChat({ t }: { t: number }) {
  const name = ASSISTANTS[assistantAt(t)];
  return (
    <div className="h-full px-4 pt-3 pb-2.5 flex flex-col">
      <div className="flex-1 flex gap-1 text-[15px] text-neutral-400 dark:text-white/40">
        Escríbele a
        <Fade id={name}><span className="text-black dark:text-white">{name}</span></Fade>
      </div>
      <ChatFooter />
    </div>
  );
}

function ChatFooter({ sending }: { sending?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="h-8 w-8 rounded-full border border-black/10 dark:border-white/15 flex items-center justify-center text-black dark:text-white"><Plus size={16} /></span>
      </div>
      <motion.span
        className="h-9 w-9 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center"
        animate={{ scale: sending ? 0.85 : 1 }}
        transition={{ duration: 0.12 }}
      >
        <ArrowUp size={17} />
      </motion.span>
    </div>
  );
}

/* 6 · Con la IA que ya usas: el chat se encoge y salen los logotipos, luego el cierre */
const LOGOS = [
  { name: "Claude", src: "/logos/claude.svg" },
  { name: "ChatGPT", src: "/logos/chatgpt.svg" },
  { name: "Gemini", src: "/logos/gemini.svg" },
];

function AssistantsScene({ t, VW, VH, mobile }: { t: number; VW: number; VH: number; mobile: boolean }) {
  const A = assistLayout(VW, VH, mobile);
  const showLogos = t >= LOGOS_AT && t < OUT_AT;

  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0 }}>
      <AnimatePresence>
        {showLogos && (
          <motion.div key="logos" className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.35 } }}>
            {t < SHRINK_AT ? (
              /* Un logotipo a la vez: el de la IA a la que le escribe el chat, cambia con fade */
              <div className="absolute" style={{ left: (VW - A.tile) / 2, top: A.logoY, width: A.tile, height: A.tile }}>
                <AnimatePresence initial={false}>
                  <motion.img
                    key={LOGOS[assistantAt(t)].name}
                    src={LOGOS[assistantAt(t)].src}
                    alt={LOGOS[assistantAt(t)].name}
                    className="absolute inset-0 brightness-0 dark:invert"
                    style={{ width: A.tile, height: A.tile }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45 }}
                  />
                </AnimatePresence>
              </div>
            ) : null}
            {/* Ya conectado por MCP: solo la frase, en grande, donde estaba el logotipo */}
            {t >= SHRINK_AT + 200 && <div className="absolute inset-x-0 px-6 flex items-center justify-center" style={{ top: A.phraseY, height: A.phraseH }}>
              <motion.p
                className={`mx-auto max-w-[760px] text-center ${mobile ? "text-[28px]" : "text-[44px]"} leading-[1.1] tracking-tight text-neutral-950 dark:text-white text-balance`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                Conéctalo a través de MCP a cualquiera de tus IAs favoritas
              </motion.p>
            </div>}
          </motion.div>
        )}
      </AnimatePresence>

      {t >= FINAL_AT && (
        <div className="absolute inset-x-0 text-center px-6" style={{ top: VH / 2 - (mobile ? 90 : 80) }}>
          <motion.p
            className={`${mobile ? "text-[30px]" : "text-5xl"} font-normal tracking-tight text-neutral-950 dark:text-white leading-tight`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            Integra componentes a tus proyectos
          </motion.p>
          <span className="inline-block overflow-hidden py-1 mt-1">
            <motion.span
              className={`inline-block ${mobile ? "text-[30px]" : "text-5xl"} font-normal tracking-tight text-neutral-950 dark:text-white`}
              initial={{ y: "110%" }}
              animate={{ y: "0%" }}
              transition={{ delay: 0.35, duration: 0.7, ease: [0.625, 0.05, 0, 1] }}
            >
              fácilmente con IA
            </motion.span>
          </span>
        </div>
      )}
    </motion.div>
  );
}
