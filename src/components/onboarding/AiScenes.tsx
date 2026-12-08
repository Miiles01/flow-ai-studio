import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Copy, Check, ArrowUp, Plus, FileCode2, Loader2, Heart, MessageCircle, Send } from "lucide-react";
import { STUDIO_COMPONENTS } from "@/lib/studioComponents";
import { pickLang } from "@/i18n";

/**
 * Escenas del tutorial después del Estudio, todas automáticas:
 *  4 · Elige una animación: componentes reales pasan en un cover flow, se detiene y el cursor elige el del centro.
 *  5 · Pégala en tu IA: la elegida queda arriba, sube un chat, se escribe la frase, se copia
 *      el prompt de la tarjeta, se pega, la IA trabaja y la animación queda en un video.
 *  6 · El chat pasa por Claude, ChatGPT y Gemini, se va y queda el mensaje final.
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
            {stage === 5 && <PasteScene t={t} VW={VW} VH={VH} mobile={mobile} phrase={phrase} username={username} />}
            {stage === 6 && <AssistantsScene t={t} VW={VW} VH={VH} mobile={mobile} />}
          </LayoutGroup>
        </div>
      )}
    </div>
  );
}

function ComponentCard({ c, w, h, ring }: { c: (typeof STUDIO_COMPONENTS)[number]; w: number; h: number; ring?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white ${ring ? "ring-2 ring-[#4059F1] ring-offset-2 dark:ring-offset-[#0f0f11]" : "ring-1 ring-black/[0.08] dark:ring-white/10"}`} style={{ width: w, height: h }}>
      <video src={c.preview_video_url} poster={c.poster_url ?? undefined} autoPlay muted loop playsInline preload="metadata" className="h-full w-full object-cover" />
    </div>
  );
}

/* 4 · Elige una animación: un cover flow de componentes que avanza, se detiene y se elige el del centro */
const STEP_AT = [600, 1400, 2200];   // momentos en que avanza una tarjeta
const STEP_MS = 520;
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
  const selected = t >= 3500;
  const pressing = t >= 3400 && t < 3600;
  const target = t >= 2700 ? { x: cx + w * 0.18, y: top + h * 0.55 } : { x: cx + w * 1.6, y: top + h + 30 };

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
            const faded = selected && !isChosen;
            return (
              <div
                key={c.slug}
                className="absolute"
                style={{ left: cx - w / 2, top, width: w, height: h, transform: `translateX(${d * gap}px) translateZ(${z}px) rotateY(${rot}deg) scale(${sc})` }}
              >
                <div style={{ opacity: faded ? op * 0.35 : op, transition: "opacity 300ms" }}>
                  {isChosen && selected ? (
                    <motion.div layoutId="picked-card"><ComponentCard c={c} w={w} h={h} ring /></motion.div>
                  ) : (
                    <ComponentCard c={c} w={w} h={h} />
                  )}
                </div>
              </div>
            );
          })}
      </div>
      {/* Nombre de la del centro y la marca de elegida */}
      <div className="absolute inset-x-0 text-center" style={{ top: top + h * 1.08 + 18 }}>
        <AnimatePresence mode="wait">
          {settled && (
            <motion.p
              key="name"
              className={`text-black dark:text-white ${mobile ? "text-[14px]" : "text-[16px]"}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {chosen.title}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {selected && (
        <motion.span
          className="absolute h-8 w-8 rounded-full bg-[#4059F1] text-white flex items-center justify-center z-20"
          style={{ left: cx + (w * 1.08) / 2 - 14, top: top - h * 0.04 - 12 }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
        >
          <Check size={16} strokeWidth={2.5} />
        </motion.span>
      )}
      <Cursor x={target.x} y={target.y} show={t >= 2400 && t < 5200} press={pressing} />
    </motion.div>
  );
}

/* 5 · Pégala en tu IA */
function PasteScene({ t, VW, VH, mobile, phrase, username }: { t: number; VW: number; VH: number; mobile: boolean; phrase: string; username: string }) {
  const pasted = t >= 5000;
  const sent = t >= 6200;
  const done = t >= 8600;
  const copied = t >= 3700;
  const hoverCard = t >= 3100 && t < 4400;

  const inputW = mobile ? VW - 24 : 680;
  const inputH = pasted && !sent ? 158 : 112;
  const inputX = (VW - inputW) / 2;
  const inputTop = VH - 16 - inputH;

  const cardH = Math.max(160, Math.min(mobile ? 240 : 300, inputTop - 40));
  const cardW = Math.round((cardH * 9) / 16);
  const cardX = (VW - cardW) / 2;
  const cardY = 12;

  const typed = phrase.slice(0, Math.max(0, Math.min(phrase.length, Math.floor((t - 900) / 45))));
  const typing = t >= 900 && t < 900 + phrase.length * 45 + 300;

  let target = { x: VW - 40, y: VH - 40 };
  if (t >= 2600) target = { x: cardX + cardW / 2, y: cardY + cardH / 2 };
  if (t >= 4200) target = { x: inputX + inputW / 2, y: inputTop + 44 };
  if (t >= 5600) target = { x: inputX + inputW - 34, y: inputTop + inputH - 30 };
  const pressing = (t >= 3600 && t < 3800) || (t >= 4900 && t < 5100) || (t >= 6100 && t < 6300);

  const status = t < 7000 ? "Leyendo el componente" : t < 7700 ? "Creando la composición" : "Integrándola en tu video";

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* La elegida, arriba; al terminar, ya dentro de un video */}
      <div className="absolute" style={{ left: cardX, top: cardY, width: cardW, height: cardH }}>
        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div key="card" layoutId="picked-card" className="relative" exit={{ opacity: 0, scale: 0.96 }}>
              <ComponentCard c={chosen} w={cardW} h={cardH} />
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
              style={{ width: cardW, height: cardH }}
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

      {/* Chat de tu IA */}
      <motion.div
        layoutId="chat-input"
        className="absolute rounded-[24px] border border-black/[0.08] dark:border-white/10 bg-[#F7F7F8] dark:bg-white/[0.06] px-4 pt-3 pb-2.5 flex flex-col"
        style={{ left: inputX, top: inputTop, width: inputW, height: inputH }}
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 0.3 }}
      >
        <div className="flex-1 min-h-0">
          {!sent ? (
            <>
              <AnimatePresence>
                {pasted && (
                  <motion.div
                    className="mb-2 inline-flex items-center gap-2.5 rounded-xl bg-white dark:bg-white/10 border border-black/[0.06] dark:border-white/10 px-3 py-2"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                  >
                    <FileCode2 size={18} className="text-black dark:text-white" strokeWidth={1.6} />
                    <span className="leading-tight">
                      <span className="block text-[13px] font-medium text-black dark:text-white">{chosenFile}</span>
                      <span className="block text-[11px] text-neutral-500 dark:text-white/50">Prompt de Miiles · 182 líneas</span>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
              <p className={`text-[15px] ${typed ? "text-black dark:text-white" : "text-neutral-400 dark:text-white/40"}`}>
                {typed || "Escríbele a tu IA"}
                {typing && <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-black animate-pulse" />}
              </p>
            </>
          ) : (
            <div className="flex items-center gap-2 pt-1 text-[15px]">
              {done ? <Check size={16} className="text-black dark:text-white" /> : <Loader2 size={16} className="animate-spin text-neutral-500 dark:text-white/50" />}
              <AnimatePresence mode="wait">
                <motion.span
                  key={done ? "done" : status}
                  className={done ? "text-black dark:text-white" : "text-neutral-500 dark:text-white/50"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {done ? `Listo, ${chosen.title} ya está en tu video` : status}
                </motion.span>
              </AnimatePresence>
            </div>
          )}
        </div>
        <ChatFooter label="Tu IA" sending={t >= 6100 && t < 6300} />
      </motion.div>

      <Cursor x={target.x} y={target.y} show={t >= 2400 && t < 6500} press={pressing} />
    </motion.div>
  );
}

function ChatFooter({ label, sending }: { label: React.ReactNode; sending?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="h-8 w-8 rounded-full border border-black/10 dark:border-white/15 flex items-center justify-center text-black dark:text-white"><Plus size={16} /></span>
        <span className="h-8 px-3 rounded-full bg-white dark:bg-white/10 border border-black/[0.06] dark:border-white/10 flex items-center text-[13px] text-black dark:text-white overflow-hidden">{label}</span>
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

/* 6 · Con la IA que ya usas */
function AssistantsScene({ t, VW, VH, mobile }: { t: number; VW: number; VH: number; mobile: boolean }) {
  const idx = Math.max(0, Math.min(ASSISTANTS.length - 1, Math.floor((t - 300) / 1100)));
  const name = ASSISTANTS[idx];
  const gone = t >= 3700;
  const inputW = mobile ? VW - 24 : 680;
  const inputH = 112;

  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0 }}>
      <AnimatePresence>
        {!gone && (
          <motion.div
            layoutId="chat-input"
            className="absolute rounded-[24px] border border-black/[0.08] dark:border-white/10 bg-[#F7F7F8] dark:bg-white/[0.06] px-4 pt-3 pb-2.5 flex flex-col"
            style={{ left: (VW - inputW) / 2, top: VH / 2 - inputH / 2 - 30, width: inputW, height: inputH }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.45, ease: EASE } }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <p className="flex-1 text-[15px] text-neutral-400 dark:text-white/40 flex gap-1 overflow-hidden">
              Escríbele a
              <AnimatePresence mode="wait">
                <motion.span key={name} className="text-black dark:text-white" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.3 }}>
                  {name}
                </motion.span>
              </AnimatePresence>
            </p>
            <ChatFooter
              label={
                <AnimatePresence mode="wait">
                  <motion.span key={name} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.3 }}>
                    {name}
                  </motion.span>
                </AnimatePresence>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      {t >= 3900 && (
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
              className={`inline-block ${mobile ? "text-[38px]" : "text-6xl"} text-neutral-950 dark:text-white`}
              style={{ fontFamily: "'WelthCatritz', serif", fontStyle: "italic" }}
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
