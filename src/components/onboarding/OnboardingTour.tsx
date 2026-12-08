import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Home, LayoutDashboard, Palette, Blocks, LayoutTemplate, Bell, Settings, Gift, Plus, PanelLeft, ArrowRight } from "lucide-react";
import logoImg from "@/assets/logo.webp";
import AiScenes from "@/components/onboarding/AiScenes";
import { useTheme } from "@/contexts/ThemeContext";

/**
 * Tutorial animado del onboarding. Abajo se ve la app real (mismo markup y clases que
 * DashboardLayout, Dashboard, Boards y Studio) con contenido de ejemplo; se dibuja a su
 * tamaño real (1440 px o 390 px) y se escala para caber. Escena 0 presenta Miiles;
 * 1 Inicio, 2 Tableros y 3 Estudio. Todo avanza solo; la app no se desmonta entre
 * escenas: el menú y el cursor se mueven en lugar de reaparecer.
 */

export const TOUR_STAGES = 7;

/** The intro plays its words and then opens the app on its own. */
const INTRO_MS = 2800;
/** Each scene stays long enough to read its title and line; Tableros only flashes by. */
const SCENE_MS: Record<number, number> = { 1: 7000, 2: 3500, 3: 7000, 4: 6000, 5: 10500, 6: 9500 };
const BARS = [1, 2, 3, 4, 5, 6];
const EASE = [0.22, 1, 0.36, 1] as const;

const COPY = [
  { title: "", text: "" },
  { title: "En Inicio editas y animas", text: "Crea tu página con una plantilla o anima tus videos con escenas listas para usar." },
  { title: "Tableros para organizar tu espacio", text: "Un canvas para ordenar ideas, armar mood boards, planificadores y lo que necesites." },
  { title: "Estudio, tu librería para editar más rápido", text: "Plantillas, componentes y escenas diseñadas para que edites en minutos." },
  { title: "Elige una animación", text: "Explora la librería del Estudio y escoge la que va con tu video." },
  { title: "Pégala en tu IA", text: "Copia el prompt, pégalo en tu asistente y la integra en tu video." },
  { title: "", text: "" },
];

const NAV = [
  { key: "inicio", label: "Inicio", icon: Home },
  { key: "tableros", label: "Tableros", icon: LayoutDashboard },
  { key: "estudio", label: "Estudio", icon: Palette },
] as const;
type Section = (typeof NAV)[number]["key"];

/** Sample content so the first look at the app is not empty. */
const SAMPLE_BOARDS = ["Plan de contenido diciembre", "Mood board marca", "Lanzamiento curso"];
const SAMPLE_PAGES = [
  { title: "Portafolio", path: "portafolio" },
  { title: "Página de ventas", path: "ventas" },
  { title: "Mi curso", path: "curso" },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 18) return "Buenas tardes";
  return "Buenas noches";
}

type Props = {
  stage: number;
  /** First name, for the intro line. */
  name: string;
  /** Full name, as the dashboard greets. */
  fullName: string;
  username: string;
  onNext: () => void;
  /** Jump to a scene from its bar. */
  onJump: (stage: number) => void;
};

export default function OnboardingTour({ stage, name, fullName, username, onNext, onJump }: Props) {
  const showApp = stage >= 1 && stage <= 3;
  const showAi = stage >= 4;
  const section: Section = NAV[Math.max(0, Math.min(2, stage - 1))].key;

  useEffect(() => {
    const t = window.setTimeout(onNext, stage === 0 ? INTRO_MS : SCENE_MS[stage]);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  return (
    <div className="relative flex flex-col h-[calc(100dvh-68px)] overflow-hidden">
      {/* Texto de arriba: qué estás viendo */}
      <div className={`relative z-10 flex-none px-5 sm:px-8 transition-[padding] duration-700 ${stage > 0 ? "pt-2 sm:pt-6" : "pt-[14vh] sm:pt-[18vh]"}`}>
        <div className="max-w-3xl mx-auto text-center">
          {/* Barras arriba del texto: se llenan con el tiempo de cada escena y al tocarlas saltas a esa escena */}
          {stage > 0 && (
            <div className="mb-4 sm:mb-6 flex justify-center gap-1" aria-label={`Paso ${stage} de ${BARS.length}`}>
              {BARS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onJump(i)}
                  aria-label={`Ir al paso ${i}`}
                  aria-current={i === stage ? "step" : undefined}
                  className="py-2 px-0.5 group"
                >
                  <span className="block h-1 w-7 sm:w-12 rounded-full bg-neutral-200 dark:bg-white/15 overflow-hidden group-hover:bg-neutral-300 dark:group-hover:bg-white/25 transition-colors">
                    <motion.span
                      key={i === stage ? `run-${stage}` : `still-${i}`}
                      className="block h-full bg-neutral-950 dark:bg-white rounded-full"
                      initial={{ width: i < stage ? "100%" : "0%" }}
                      animate={{ width: i <= stage ? "100%" : "0%" }}
                      transition={i === stage ? { duration: SCENE_MS[stage] / 1000, ease: "linear" } : { duration: 0 }}
                    />
                  </span>
                </button>
              ))}
            </div>
          )}
          <AnimatePresence mode="wait">
            {stage === 0 ? (
              <motion.div key="intro" exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }}>
                <motion.p
                  className="text-3xl sm:text-5xl font-normal tracking-tight text-neutral-950 dark:text-white leading-tight"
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
                        className="inline-block text-4xl sm:text-6xl font-normal tracking-tight text-neutral-950 dark:text-white"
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
                  className="mt-5 text-neutral-700 dark:text-white/70 text-base max-w-sm mx-auto"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.4, duration: 0.5 }}
                >
                  {name ? `${name}, te` : "Te"} mostramos cómo funciona.
                </motion.p>
              </motion.div>
            ) : (
              COPY[stage].title && <motion.div
                key={stage}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                <h2 className="text-2xl sm:text-4xl font-normal tracking-tight text-neutral-950 dark:text-white leading-tight text-balance">{COPY[stage].title}</h2>
                <p className="mt-2 text-sm sm:text-base text-neutral-700 dark:text-white/70 max-w-md mx-auto leading-relaxed">{COPY[stage].text}</p>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>

      <div className="relative flex-1 min-h-0 mt-6 sm:mt-10">
        {/* La app real, asomada desde abajo */}
        <motion.div
          className="absolute inset-0 px-3 sm:px-8"
          initial={false}
          animate={{ y: showApp ? "0%" : "105%", opacity: showApp ? 1 : 0 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          <ScaledApp section={section} fullName={fullName} username={username} />
        </motion.div>
        {/* Elegir una animación, pegarla en tu IA y verla en tu video */}
        <AnimatePresence>
          {showAi && (
            <motion.div
              key="ai"
              className="absolute inset-0 px-3 sm:px-8 pb-4"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.3 }}
            >
              <AiScenes stage={stage} username={username} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Draws the app at its real width and scales it down to the frame, cut at the bottom. */
function ScaledApp({ section, fullName, username }: { section: Section; fullName: string; username: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mobile = box.w > 0 && box.w < 640;
  const VW = mobile ? 390 : 1440;
  const scale = box.w ? box.w / VW : 0;
  const VH = scale ? Math.max(box.h / scale, 600) : 900;

  return (
    <div
      ref={frame}
      className="mx-auto max-w-[1180px] h-[calc(100%+40px)] rounded-t-[24px] sm:rounded-t-[32px] border-solid border-neutral-300 dark:border-white/25 overflow-hidden bg-background dark:bg-[#0f0f11]"
      style={{ borderWidth: "1.5px 1.5px 0 1.5px" }}
    >
      {scale > 0 && (
        <div style={{ width: VW, height: VH, transform: `scale(${scale})`, transformOrigin: "top left" }} className="relative">
          <AppScreen section={section} mobile={mobile} fullName={fullName} username={username} height={VH} />
        </div>
      )}
    </div>
  );
}

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.25, 0.1, 0.25, 1] as const } },
};
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

/* Same structure and classes as DashboardLayout: floating sidebar on desktop, top bar on mobile. */
function AppScreen({ section, mobile, fullName, username, height }: { section: Section; mobile: boolean; fullName: string; username: string; height: number }) {
  const { isDark } = useTheme();
  const first = fullName.split(" ")[0] || "";
  const initial = (fullName || "M").charAt(0).toUpperCase();
  const navY: Record<Section, number> = { inicio: 0, tableros: 1, estudio: 2 };

  return (
    <div className="flex w-full bg-background dark:bg-[#0f0f11] text-black dark:text-white" style={{ height }}>
      {!mobile && (
        <div className="relative w-[256px] shrink-0 py-[40px] pl-6 pr-2 h-full">
          <div className="flex flex-col h-full rounded-[50px] overflow-hidden w-full" style={{ background: isDark ? "linear-gradient(to bottom, #151517, #0f0f11)" : "linear-gradient(to bottom, #FDFDFD, #F8F9FD)" }}>
            <div className="flex flex-col h-full py-4">
              <div className="pt-2 pb-8 px-8">
                <div className="flex mb-4"><span className="h-7 w-7 flex items-center justify-center"><PanelLeft className="h-4 w-4" /></span></div>
                <div className="flex items-center gap-3">
                  <img src={logoImg} alt="" className="h-8 w-8" />
                  <span className="text-3xl font-normal tracking-tight text-black dark:text-white">miiles</span>
                </div>
              </div>
              <div className="px-6 space-y-1">
                {NAV.map(({ key, label, icon: Icon }) => {
                  const on = section === key;
                  return (
                    <div key={key} className="relative">
                      {on && (
                        <motion.span layoutId="tour-nav" className="absolute inset-0 rounded-[25px] bg-white dark:bg-white/10 border border-[#F3F4F6] dark:border-white/10 shadow-sm dark:shadow-none" transition={{ type: "spring", stiffness: 380, damping: 34 }} />
                      )}
                      <div className={`relative flex items-center w-full gap-3 px-5 py-4 rounded-[25px] border border-transparent dark:border-white/10 text-black dark:text-white ${on ? "font-normal" : "font-light"}`}>
                        <Icon className="h-[22px] w-[22px] flex-shrink-0" strokeWidth={1.5} />
                        <span className="text-[15px]">{label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex-1" />
              <div className="mx-6 mb-3 px-3 py-3 rounded-[20px] flex items-center gap-3 text-left bg-white dark:bg-white/5 border border-[#F3F4F6] dark:border-white/10 shadow-sm dark:shadow-none">
                <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-zinc-100 dark:bg-white/10"><Gift size={17} className="text-black dark:text-white" strokeWidth={1.7} /></div>
                <div className="min-w-0">
                  <p className="text-[13px] font-normal leading-tight text-black dark:text-white">Afiliados</p>
                  <p className="text-[11px] text-muted-foreground font-light leading-tight mt-0.5">Comparte tu link y recibe comisiones</p>
                </div>
              </div>
              <div className="mx-6 mb-4 mt-3 px-2 py-2 flex items-center gap-3">
                <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ring-2 ring-white dark:ring-black/60 shadow-sm bg-black dark:bg-white/20">
                  <span className="text-white text-sm font-normal">{initial}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-normal truncate text-black dark:text-white">{first}</p>
                  <p className="text-[13px] text-muted-foreground font-light">Plan Gratis</p>
                </div>
              </div>
            </div>
          </div>
          {/* Cursor que va eligiendo la sección */}
          <motion.div
            className="absolute z-20 pointer-events-none"
            initial={false}
            animate={{ left: 160, top: 196 + navY[section] * 60 }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24"><path d="M4 3l16 8-8 2-6 7z" className="fill-[#111] stroke-white dark:fill-white dark:stroke-black" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </motion.div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 relative">
        {mobile && (
          <header className="h-12 flex items-center px-4 bg-background dark:bg-[#0f0f11]">
            <span className="h-7 w-7 flex items-center justify-center"><PanelLeft className="h-4 w-4" /></span>
          </header>
        )}
        <div className="absolute top-5 right-6 z-10 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 dark:border-white/20 bg-white dark:bg-white/10 text-black dark:text-white shadow-sm dark:shadow-none"><Bell size={16} /></span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 dark:border-white/20 bg-white dark:bg-white/10 text-black dark:text-white shadow-sm dark:shadow-none"><Settings size={16} /></span>
        </div>
        {/* En celular el menú lateral está guardado: las pestañas indican la sección */}
        {mobile && (
          <div className="flex items-center gap-1 px-8 pt-2">
            {NAV.map(({ key, label }) => (
              <div key={key} className="relative px-4 h-9 flex items-center rounded-full text-[13px] text-black dark:text-white">
                {section === key && <motion.span layoutId="tour-tab" className="absolute inset-0 rounded-full bg-miiles-gray-50 dark:bg-white/10 border border-[#F3F4F6] dark:border-white/10" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}
                <span className="relative">{label}</span>
              </div>
            ))}
          </div>
        )}
        <main className="dashboard-scope flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {section === "inicio" && <InicioPage key="inicio" mobile={mobile} fullName={fullName} />}
            {section === "tableros" && <TablerosPage key="tableros" mobile={mobile} />}
            {section === "estudio" && <EstudioPage key="estudio" mobile={mobile} username={username} />}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

const pagePad = (mobile: boolean) => (mobile ? "p-8 max-w-5xl mx-auto space-y-12" : "px-12 pb-12 pt-24 max-w-5xl mx-auto space-y-12");

/* Dashboard.tsx, tal cual: saludo, tres tarjetas y Mis tableros (sin el banner de novedades). */
function InicioPage({ mobile, fullName }: { mobile: boolean; fullName: string }) {
  const card = "p-5 rounded-lg shadow-md text-left bg-white dark:bg-white/5";
  const iconBox = "w-8 h-8 rounded-sm bg-background dark:bg-[#0f0f11] shadow-sm flex items-center justify-center";
  return (
    <motion.div className={pagePad(mobile)} variants={containerVariants} initial="hidden" animate="visible" exit="exit">
      <motion.div variants={sectionVariants}>
        <h1 className={`${mobile ? "text-2xl" : "text-3xl"} font-normal leading-tight text-black dark:text-white`}>
          {greeting()},<br />
          <span className="font-medium text-black dark:text-white">{fullName}</span>
        </h1>
        <p className="text-miiles-gray-400 mt-2 text-sm font-light">¿Qué vamos hacer hoy?</p>
      </motion.div>
      <motion.div variants={sectionVariants} className={`grid gap-5 ${mobile ? "grid-cols-2" : "grid-cols-3"}`}>
        {[
          { icon: <Blocks size={16} className="text-black dark:text-white" />, label: "Animaciones" },
          { icon: <LayoutTemplate size={16} className="text-black dark:text-white" />, label: "Crea una página" },
        ].map((c) => (
          <div key={c.label} className={card}>
            <div className={`${iconBox} mb-4`}>{c.icon}</div>
            <p className={`${mobile ? "text-xl" : "text-2xl"} font-normal leading-tight text-foreground`}>{c.label}</p>
          </div>
        ))}
        <div className={`${card} ${mobile ? "col-span-2" : ""}`}>
          <div className={`${iconBox} mb-3`}><Bell size={16} className="text-black dark:text-white" /></div>
          <p className="text-2xl font-normal text-foreground">0</p>
          <p className="text-xs text-miiles-gray-400 font-light mt-1">Notificaciones</p>
        </div>
      </motion.div>
      <motion.div variants={sectionVariants}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-normal text-foreground">Mis tableros</h2>
          <span className="text-xs text-foreground/60 flex items-center gap-1 font-light">Ver todos <ArrowRight size={12} /></span>
        </div>
        <div className="flex gap-4 overflow-hidden">
          {SAMPLE_BOARDS.map((b) => (
            <div key={b} className={`shrink-0 ${mobile ? "w-[280px]" : "w-[320px]"} aspect-[4/3] rounded-[24px] overflow-hidden bg-white dark:bg-black dark:ring-1 dark:ring-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col justify-end p-6 m-2`}>
              <div className="flex items-center gap-3 text-black dark:text-white">
                <LayoutDashboard className="w-[22px] h-[22px]" strokeWidth={1.5} />
                <span className="font-normal text-[16px] truncate">{b}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* Boards.tsx, tal cual, con tres tableros de ejemplo. */
function TablerosPage({ mobile }: { mobile: boolean }) {
  return (
    <motion.div className={pagePad(mobile)} variants={containerVariants} initial="hidden" animate="visible" exit="exit">
      <motion.div variants={sectionVariants} className="flex items-center justify-between flex-wrap gap-4">
        <h1 className={`${mobile ? "text-2xl" : "text-3xl"} font-normal text-black dark:text-white`}>Mis Tableros</h1>
        <span className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-light bg-black text-white dark:border-white/10">
          <Plus size={16} /> Nuevo tablero
        </span>
      </motion.div>
      <div className={`grid gap-6 ${mobile ? "grid-cols-1" : "grid-cols-3"}`}>
        {SAMPLE_BOARDS.map((b) => (
          <motion.div key={b} variants={sectionVariants} className="aspect-[4/3] rounded-[24px] overflow-hidden relative flex flex-col justify-end p-6 bg-white dark:bg-black dark:ring-1 dark:ring-white/10 shadow-md dark:shadow-none">
            <div className="flex items-center gap-3 min-w-0 text-black dark:text-white">
              <LayoutDashboard className="w-[22px] h-[22px] shrink-0" strokeWidth={1.5} />
              <span className="font-normal text-[16px] truncate">{b}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/* Studio.tsx, solo lo de arriba: el título y Mis páginas con páginas de ejemplo. */
function EstudioPage({ mobile, username }: { mobile: boolean; username: string }) {
  const { isDark } = useTheme();
  const handle = username || "tunombre";
  return (
    <motion.div className={pagePad(mobile)} variants={containerVariants} initial="hidden" animate="visible" exit="exit">
      <motion.div variants={sectionVariants}>
        <h1 className={`${mobile ? "text-2xl" : "text-3xl"} font-normal text-foreground`}>Estudio</h1>
      </motion.div>
      <motion.section variants={sectionVariants} className="space-y-6">
        <h2 className={`${mobile ? "text-xl" : "text-2xl"} font-medium text-foreground`}>Mis páginas</h2>
        <div className={`grid gap-x-5 gap-y-8 pt-2 ${mobile ? "grid-cols-2" : "grid-cols-3"}`}>
          {SAMPLE_PAGES.map((p) => (
            <div key={p.path}>
              <div
                className="relative flex h-[136px] w-full items-start justify-center overflow-hidden rounded-[24px] pt-14"
                style={{ background: isDark ? "linear-gradient(180deg, #121212 0%, #0A0A0A 100%)" : "linear-gradient(180deg, #FDFDFD 0%, #F8F9FD 100%)" }}
              >
                <div className={`w-[76%] overflow-hidden rounded-[8px] ${isDark ? "" : "shadow-[0_8px_24px_-10px_rgba(28,30,42,0.10)]"}`}>
                  <img src={isDark ? "/studio-pages/pagina-oscuro.svg" : "/studio-pages/pagina-claro.svg"} alt="" className="block aspect-[4/3] h-auto w-full" />
                </div>
                <span className="absolute right-4 top-4 z-10 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-normal bg-white dark:bg-white/10 text-black dark:text-white shadow-sm dark:shadow-none">
                  <span className="h-1.5 w-1.5 rounded-full bg-miiles-blue" /> Visible
                </span>
              </div>
              <div className="mt-3 min-w-0">
                <p className="h-8 flex items-center text-base font-normal text-foreground truncate">{p.title}</p>
                <p className="truncate text-xs font-light text-muted-foreground">wearemiiles.com/{handle}/{p.path}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>
    </motion.div>
  );
}
