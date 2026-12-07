import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Home, LayoutDashboard, Palette, Clapperboard, LayoutTemplate, Blocks, Check } from "lucide-react";
import logoImg from "@/assets/logo.webp";
import { STUDIO_COMPONENTS } from "@/lib/studioComponents";

/**
 * Tutorial animado del onboarding: una maqueta de la app que se mueve conforme avanzas.
 * Escena 0 presenta Miiles; 1 Inicio, 2 Tableros y 3 Estudio. La maqueta no se desmonta
 * entre escenas, así el menú y el contenido se transforman en lugar de reaparecer.
 */

export const TOUR_STAGES = 4;

const EASE = [0.22, 1, 0.36, 1] as const;
const NAV = [
  { key: "inicio", label: "Inicio", icon: Home },
  { key: "tableros", label: "Tableros", icon: LayoutDashboard },
  { key: "estudio", label: "Estudio", icon: Palette },
] as const;

const COPY = [
  { title: "", text: "" },
  { title: "En Inicio editas y animas", text: "Crea tu página con una plantilla o anima tus videos con escenas listas para usar." },
  { title: "Tableros para organizar tu espacio", text: "Un canvas para ordenar ideas, armar mood boards, planificadores y lo que necesites." },
  { title: "Estudio, tu librería para editar más rápido", text: "Plantillas, componentes y escenas diseñadas para que edites en minutos." },
];

const THUMBS = ["ugc-v22", "ugc-v25", "ugc-v21"].map((v) => `https://wearemiiles.com/studio/thumbs/${v}.jpg`);
const POSTERS = STUDIO_COMPONENTS.filter((c) => c.poster_url).slice(0, 8).map((c) => ({ src: c.poster_url as string, title: c.title }));

type Props = {
  stage: number;
  name: string;
  onNext: () => void;
};

/** The intro plays its words and then opens the app on its own. */
const INTRO_MS = 2800;

export default function OnboardingTour({ stage, name, onNext }: Props) {
  const showApp = stage > 0;

  useEffect(() => {
    if (stage !== 0) return;
    const t = window.setTimeout(onNext, INTRO_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const active = NAV[Math.max(0, stage - 1)].key;
  const isLast = stage === TOUR_STAGES - 1;

  return (
    <div className="relative flex flex-col h-[calc(100dvh-72px)] overflow-hidden">
      {/* Texto de arriba: qué estás viendo y qué hacer */}
      <div className={`relative z-10 flex-none px-5 sm:px-8 transition-[padding] duration-700 ${showApp ? "pt-2 sm:pt-6" : "pt-[14vh] sm:pt-[18vh]"}`}>
        <div className="max-w-3xl mx-auto text-center">
          <AnimatePresence mode="wait">
            {stage === 0 ? (
              <motion.div key="intro" exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }}>
                <motion.p
                  className="text-3xl sm:text-5xl font-normal tracking-tight text-neutral-950 leading-tight"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE }}
                >
                  Con Miiles puedes
                </motion.p>
                <div className="mt-2 flex flex-wrap justify-center gap-x-4 sm:gap-x-6">
                  {["crear,", "editar", "y aprender"].map((w, i) => (
                    <span key={w} className="inline-block overflow-hidden py-1">
                      <motion.span
                        className="inline-block text-4xl sm:text-6xl text-neutral-950"
                        style={{ fontFamily: "'WelthCatritz', serif", fontStyle: "italic" }}
                        initial={{ y: "110%" }}
                        animate={{ y: "0%" }}
                        transition={{ delay: 0.45 + i * 0.28, duration: 0.7, ease: [0.625, 0.05, 0, 1] }}
                      >
                        {w}
                      </motion.span>
                    </span>
                  ))}
                </div>
                <motion.p
                  className="mt-5 text-neutral-700 text-base max-w-sm mx-auto"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.4, duration: 0.5 }}
                >
                  {name ? `${name}, te` : "Te"} mostramos cómo en tres pasos.
                </motion.p>
              </motion.div>
            ) : (
              <motion.div
                key={stage}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                <p className="text-xs font-medium text-neutral-500 mb-2">{stage} de 3</p>
                <h2 className="text-2xl sm:text-4xl font-normal tracking-tight text-neutral-950 leading-tight text-balance">{COPY[stage].title}</h2>
                <p className="mt-2 text-sm sm:text-base text-neutral-700 max-w-md mx-auto leading-relaxed">{COPY[stage].text}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {stage > 0 && (
            <motion.div className="mt-5 sm:mt-6 flex justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <button
                type="button"
                onClick={onNext}
                className="h-11 px-9 rounded-full bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
              >
                {isLast ? "Terminar" : "Siguiente"}
              </button>
            </motion.div>
          )}
        </div>
      </div>

      {/* La app, asomada desde abajo */}
      <motion.div
        className="relative flex-1 min-h-0 mt-6 sm:mt-10 px-3 sm:px-8"
        initial={false}
        animate={{ y: showApp ? "0%" : "105%", opacity: showApp ? 1 : 0 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <div className="mx-auto max-w-[1100px] h-[calc(100%+40px)] rounded-t-[28px] sm:rounded-t-[36px] bg-[#F8F9FD] border border-b-0 border-black/[0.06] flex overflow-hidden">
          {/* Menú lateral (desktop y tablet) */}
          <aside className="hidden md:flex flex-col w-[210px] shrink-0 p-5 gap-6">
            <div className="flex items-center gap-2.5 px-2 pt-1">
              <img src={logoImg} alt="" className="h-6 w-6" />
              <span className="text-xl font-normal tracking-tight text-black">miiles</span>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV.map(({ key, label, icon: Icon }) => (
                <div key={key} className="relative flex items-center gap-3 px-4 py-3 rounded-[22px] text-[14px] text-black">
                  {active === key && (
                    <motion.span layoutId="tour-nav" className="absolute inset-0 rounded-[22px] bg-white border border-[#F3F4F6]" transition={{ type: "spring", stiffness: 380, damping: 34 }} />
                  )}
                  <Icon className="relative h-[18px] w-[18px]" strokeWidth={1.5} />
                  <span className={`relative ${active === key ? "font-normal" : "font-light"}`}>{label}</span>
                </div>
              ))}
            </nav>
          </aside>

          <div className="flex-1 min-w-0 flex flex-col bg-white md:rounded-tl-[28px] md:border-l md:border-t border-black/[0.04] md:mt-3">
            {/* Pestañas (celular) */}
            <div className="md:hidden flex items-center gap-1 p-3">
              {NAV.map(({ key, label }) => (
                <div key={key} className="relative px-4 h-9 flex items-center rounded-full text-[13px] text-black">
                  {active === key && (
                    <motion.span layoutId="tour-tab" className="absolute inset-0 rounded-full bg-neutral-100" transition={{ type: "spring", stiffness: 380, damping: 34 }} />
                  )}
                  <span className="relative">{label}</span>
                </div>
              ))}
            </div>

            <div className="relative flex-1 min-h-0 overflow-hidden">
              <AnimatePresence mode="wait">
                {active === "inicio" && <InicioScene key="inicio" name={name} />}
                {active === "tableros" && <TablerosScene key="tableros" />}
                {active === "estudio" && <EstudioScene key="estudio" />}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const scene = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3, staggerChildren: 0.09, delayChildren: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};
const pop = {
  initial: { opacity: 0, y: 18, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE } },
};

function InicioScene({ name }: { name: string }) {
  return (
    <motion.div className="absolute inset-0 p-4 sm:p-8 space-y-4 sm:space-y-6" variants={scene} initial="initial" animate="animate" exit="exit">
      <motion.div variants={pop}>
        <p className="text-xl sm:text-3xl font-normal text-black leading-tight">Buenas tardes{name ? `, ${name}` : ""}</p>
        <p className="text-xs sm:text-sm font-light text-neutral-500 mt-1">¿Qué vamos a hacer hoy?</p>
      </motion.div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-xl">
        {[
          { icon: Clapperboard, label: "Animaciones", hint: "Escenas para tus videos" },
          { icon: LayoutTemplate, label: "Crea una página", hint: "Portafolio o ventas" },
        ].map(({ icon: Icon, label, hint }, i) => (
          <motion.div key={label} variants={pop} className="relative rounded-2xl bg-[#F4F5FA] p-4 sm:p-5">
            <Icon className="h-5 w-5 text-black" strokeWidth={1.5} />
            <p className="mt-3 sm:mt-6 text-sm sm:text-lg font-normal text-black">{label}</p>
            <p className="text-[11px] sm:text-xs font-light text-neutral-500">{hint}</p>
            {i === 0 && (
              <motion.span
                className="absolute -inset-[3px] rounded-[18px] border-2 border-[#4059F1] pointer-events-none"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: [0, 1, 1, 0.6], scale: 1 }}
                transition={{ delay: 1.1, duration: 1.4 }}
              />
            )}
          </motion.div>
        ))}
      </div>
      <motion.div variants={pop} className="flex gap-3 sm:gap-4">
        {POSTERS.slice(0, 3).map((p, i) => (
          <motion.div
            key={p.src}
            className="w-24 sm:w-36 rounded-xl bg-[#F4F5FA] overflow-hidden"
            initial={{ rotate: 0 }}
            animate={{ rotate: [-3, 0, 3][i] }}
            transition={{ delay: 0.9 + i * 0.1, type: "spring", stiffness: 120, damping: 14 }}
          >
            <img src={p.src} alt="" className="w-full aspect-[9/16] object-cover mix-blend-multiply" />
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}

function TablerosScene() {
  const notes = [
    { text: "Ideas para reels", color: "#FEF3C7", x: "6%", y: "10%", r: -4 },
    { text: "Guion del lunes", color: "#FEEDED", x: "30%", y: "46%", r: 3 },
  ];
  return (
    <motion.div
      className="absolute inset-0"
      variants={scene}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ backgroundImage: "radial-gradient(circle, rgba(0,0,0,0.12) 1px, transparent 1.5px)", backgroundSize: "20px 20px" }}
    >
      {notes.map((n) => (
        <motion.div
          key={n.text}
          variants={pop}
          className="absolute w-28 sm:w-40 aspect-square rounded-lg p-3 text-[12px] sm:text-sm font-normal text-black"
          style={{ left: n.x, top: n.y, background: n.color, rotate: n.r }}
        >
          {n.text}
        </motion.div>
      ))}
      {/* Mood board */}
      <motion.div variants={pop} className="absolute left-[44%] sm:left-[38%] top-[8%] grid grid-cols-2 gap-1.5 p-2 rounded-xl bg-[#F4F5FA] w-36 sm:w-56">
        <p className="col-span-2 text-[11px] sm:text-xs font-medium text-black px-1 pb-1">Mood board</p>
        {[...THUMBS, POSTERS[3]?.src].filter(Boolean).slice(0, 4).map((src) => (
          <img key={src} src={src} alt="" className="w-full aspect-square object-cover rounded-md bg-white" />
        ))}
      </motion.div>
      {/* Planificador */}
      <motion.div variants={pop} className="hidden sm:block absolute right-[5%] top-[14%] w-56 rounded-xl bg-[#F4F5FA] p-4">
        <p className="text-sm font-medium text-black">Planificador</p>
        <p className="text-[11px] text-neutral-500 mb-3">Esta semana</p>
        {["Grabar 3 videos", "Editar con escenas", "Publicar portafolio"].map((t, i) => (
          <motion.div
            key={t}
            className="flex items-center gap-2 py-1.5 text-[13px] text-black"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.9 + i * 0.15 }}
          >
            <span className={`h-4 w-4 rounded-[5px] border flex items-center justify-center ${i < 2 ? "bg-black border-black" : "border-neutral-400 bg-white"}`}>
              {i < 2 && <Check className="h-3 w-3 text-white" strokeWidth={2.5} />}
            </span>
            <span className={i < 2 ? "line-through text-neutral-400" : ""}>{t}</span>
          </motion.div>
        ))}
      </motion.div>
      {/* Cursor colaborando */}
      <motion.div
        className="absolute flex items-start pointer-events-none"
        initial={{ left: "70%", top: "80%", opacity: 0 }}
        animate={{ left: "52%", top: "58%", opacity: 1 }}
        transition={{ delay: 1, duration: 1.2, ease: EASE }}
      >
        <svg className="w-5 h-5 rotate-[-10deg]" viewBox="0 0 24 24"><path d="M4 3l16 8-8 2-6 7z" fill="#4059F1" stroke="white" strokeWidth="2" strokeLinejoin="round" /></svg>
        <span className="-ml-1.5 mt-4 rounded-full px-3 py-1 text-[10px] font-semibold bg-[#4059F1] text-white">Sofía</span>
      </motion.div>
    </motion.div>
  );
}

function EstudioScene() {
  return (
    <motion.div className="absolute inset-0 p-4 sm:p-8" variants={scene} initial="initial" animate="animate" exit="exit">
      <motion.div variants={pop} className="flex gap-2 mb-4 sm:mb-6 overflow-hidden">
        {[
          { icon: LayoutTemplate, label: "Plantillas" },
          { icon: Blocks, label: "Componentes" },
          { icon: Clapperboard, label: "Escenas" },
        ].map(({ icon: Icon, label }, i) => (
          <span
            key={label}
            className={`shrink-0 inline-flex items-center gap-1.5 h-8 sm:h-9 px-3 sm:px-4 rounded-full text-[12px] sm:text-sm ${i === 1 ? "bg-neutral-950 text-white" : "bg-neutral-100 text-neutral-700"}`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.6} /> {label}
          </span>
        ))}
      </motion.div>
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {POSTERS.map((p, i) => (
          <motion.div key={p.src} variants={pop} className={`relative ${i >= 6 ? "hidden sm:block lg:hidden" : ""}`}>
            <div className="rounded-xl bg-[#F4F5FA] overflow-hidden"><img src={p.src} alt="" className="w-full aspect-[9/16] object-cover mix-blend-multiply" /></div>
            {i === 1 && (
              <motion.span
                className="absolute left-2 right-2 bottom-2 text-center whitespace-nowrap rounded-full bg-neutral-950 text-white text-[10px] sm:text-xs font-medium py-1.5"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.4 }}
              >
                Copiar prompt
              </motion.span>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
