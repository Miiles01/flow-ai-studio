import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocalePath } from "@/hooks/useLocalePath";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import LandingNavbar from "@/components/LandingNavbar";
import LandingFooter from "@/components/LandingFooter";
import ProTrialDialog from "@/components/ProTrialDialog";
import { usePageSeo } from "@/hooks/usePageSeo";
import { useHeadTags } from "@/hooks/useHeadTags";
import { langOf, LOCALE_OF } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { getFlowSession } from "@/lib/userFlow";
import logoImg from "@/assets/logo.webp";
import creadoresHeroImg from "@/assets/creadores-hero-grupo.jpg";
import LogosRotativos from "@/components/LogosRotativos";
import TestimoniosCreadores from "@/components/landing/TestimoniosCreadores";
import { useTheme } from "@/contexts/ThemeContext";
import { MousePointer, Hand, Square, Type, ListTodo, Image as ImageIcon, SquareDashed, ArrowLeft, Settings2, Share2, Undo2, Redo2, PanelRight, Plus, Minus, Gift, Link2, Percent, Users, Check } from "lucide-react";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, CustomEase, MorphSVGPlugin);
if (!CustomEase.get("osmo-ease")) {
  CustomEase.create("osmo-ease", "0.625, 0.05, 0, 1");
}

/* ─── Checklist Item Helper ────────────────────────────────────────────── */
const ChecklistItem = ({ checked, label, isPlaceholder = false }: { checked: boolean; label: string; isPlaceholder?: boolean }) => (
  <div className="flex items-start gap-1.5 text-[8px] leading-tight">
    {isPlaceholder ? (
      <div className="w-3 h-3 rounded-full border border-dashed border-black/20 flex-shrink-0 mt-0.5" />
    ) : checked ? (
      <div className="w-3 h-3 rounded-full bg-[#4059F1] flex items-center justify-center flex-shrink-0 mt-0.5 text-white">
        <svg width="6" height="6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
    ) : (
      <div className="w-3 h-3 rounded-full border border-black/15 flex-shrink-0 mt-0.5" />
    )}
    <span className={isPlaceholder ? "text-black/35 font-light" : checked ? "text-black/45 line-through font-light" : "text-black/75 font-light"}>
      {label}
    </span>
  </div>
);

/* ─── Mockup: Tablero con flujo — UI fiel al app real ──────────────────── */
/* ─── Demo: portafolio generado con Miiles ─────────────────────────────────
   Muestra la plantilla UGC V4 (public/demos/portafolio-ale) a escala de escritorio, en bucle: loader "Hola, soy Ale", la sección
   de inicio, dos pasos de scroll hasta "Marcas que confiaron en mí" y de regreso
   arriba. El demo avisa por postMessage a dónde va el cursor (en coordenadas de su
   ventana de 1440 × 900) y cuándo termina; aquí se dibuja el cursor encima y se
   reinicia. Solo corre mientras la sección está a la vista. */
const PORTFOLIO_DEMO_SRC = "/demos/portafolio-ale/index.html";
const DEMO_WIDTH = 1440;
const DEMO_HEIGHT = 900;

const PortfolioDemo = () => {
  const { t } = useTranslation();
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  // 0 = todavía no se ha visto; cada valor nuevo monta otro iframe y la animación empieza de cero
  const [run, setRun] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const inViewRef = useRef(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0, dur: 0, show: false });

  // Cursor y reinicio, según los avisos del demo
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const data = e.data as { type?: string; cursor?: { x: number; y: number; dur: number; show: boolean }; done?: boolean };
      if (data?.type !== "miiles-demo") return;
      if (data.cursor) setCursor(data.cursor);
      if (data.done) {
        setCursor((c) => ({ ...c, show: false }));
        if (inViewRef.current) setRun((n) => n + 1);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const resize = () => setScale(el.getBoundingClientRect().width / DEMO_WIDTH);
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    let outOfView = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
        if (entry.intersectionRatio >= 0.5 && outOfView) {
          outOfView = false;
          setRun((n) => n + 1);
        } else if (!entry.isIntersecting) {
          outOfView = true;
          setCursor((c) => ({ ...c, show: false }));
        }
      },
      { threshold: [0, 0.5] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="w-full rounded-3xl overflow-hidden border border-black/8 shadow-[0_24px_80px_rgba(0,0,0,0.10)] bg-white flex flex-col">
      <div
        ref={frameRef}
        className="relative w-full overflow-hidden bg-[#4059F1]"
        style={{ height: DEMO_HEIGHT * scale }}
      >
        {run > 0 && (
          <iframe
            key={run}
            ref={iframeRef}
            src={`${PORTFOLIO_DEMO_SRC}#${encodeURIComponent(JSON.stringify(t("affiliates.portfolioCopy", { returnObjects: true })))}`}
            title={t("affiliates.portfolioTitle")}
            tabIndex={-1}
            aria-hidden="true"
            scrolling="no"
            className="absolute top-0 left-0 border-0 pointer-events-none"
            style={{ width: DEMO_WIDTH, height: DEMO_HEIGHT, transform: `scale(${scale})`, transformOrigin: "top left" }}
          />
        )}
        {/* Cursor que explora el portafolio (el mismo del mockup de Tableros) */}
        <motion.div
          className="absolute pointer-events-none z-10"
          style={{ top: 0, left: 0 }}
          initial={false}
          animate={{ x: cursor.x * scale, y: cursor.y * scale, opacity: cursor.show ? 1 : 0 }}
          transition={{ x: { duration: cursor.dur, ease: [0.25, 0.1, 0.25, 1] }, y: { duration: cursor.dur, ease: [0.25, 0.1, 0.25, 1] }, opacity: { duration: 0.3 } }}
        >
          <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
            <path d="M0 0L0 20L5.5 14.5L9 22L11.5 21L8 13.5L15 13.5L0 0Z" fill="#111" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
        </motion.div>
      </div>
    </div>
  );
};

const AnimatedDashboardMockup = () => {
  const { t } = useTranslation();
  const [scale, setScale] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      if (!containerRef.current) return;
      const width = containerRef.current.getBoundingClientRect().width;
      const newScale = Math.min(1, (width - 64) / 960);
      setScale(newScale);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  const [phase, setPhase] = useState<'idle' | 'enter' | 'hover_sidebar' | 'click_sidebar' | 'open_popup' | 'hover_generate' | 'click_generate' | 'show_link' | 'hover_copy' | 'click_copy' | 'copied'>('idle');

  const isPopupOpen = ['open_popup', 'hover_generate', 'click_generate', 'show_link', 'hover_copy', 'click_copy', 'copied'].includes(phase);
  const isHoveredRef = useRef(false);

  // IntersectionObserver to pause loop off-screen
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        isHoveredRef.current = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    
    const delay = async (ms: number) => {
      await new Promise<void>(resolve => {
        const t = setTimeout(resolve, ms);
        timers.push(t);
      });
      // Pause loop if not hovered
      while (active && !isHoveredRef.current) {
        await new Promise<void>(resolve => {
          const t = setTimeout(resolve, 100);
          timers.push(t);
        });
      }
    };

    const runSequence = async () => {
      // Wait for intersection before starting
      while (active && !isHoveredRef.current) {
        await new Promise<void>(r => { const t = setTimeout(r, 100); timers.push(t); });
      }

      while (active) {
        setPhase('idle');
        await delay(1000);
        if (!active) break;
        
        setPhase('enter');
        await delay(1200);
        if (!active) break;
        
        setPhase('hover_sidebar');
        await delay(1000);
        if (!active) break;
        
        setPhase('click_sidebar');
        await delay(300);
        if (!active) break;
        
        setPhase('open_popup');
        await delay(1000);
        if (!active) break;
        
        setPhase('hover_generate');
        await delay(1000);
        if (!active) break;
        
        setPhase('click_generate');
        await delay(300);
        if (!active) break;
        
        setPhase('show_link');
        await delay(200);
        if (!active) break;
        
        setPhase('hover_copy');
        await delay(1000);
        if (!active) break;
        
        setPhase('click_copy');
        await delay(300);
        if (!active) break;
        
        setPhase('copied');
        await delay(2500);
      }
    };
    
    runSequence();
    
    return () => {
      active = false;
      timers.forEach(clearTimeout);
    };
  }, []);

  const getCursorPos = () => {
    switch (phase) {
      case 'idle':
        return { x: 480, y: 560, opacity: 0, scale: 1 };
      case 'enter':
        return { x: 480, y: 280, opacity: 1, scale: 1 };
      case 'hover_sidebar':
        return { x: 115, y: 430, opacity: 1, scale: 1 };
      case 'click_sidebar':
        return { x: 115, y: 430, opacity: 1, scale: 0.82 };
      case 'open_popup':
        return { x: 115, y: 430, opacity: 1, scale: 1 };
      case 'hover_generate':
        return { x: 480, y: 315, opacity: 1, scale: 1 };
      case 'click_generate':
        return { x: 480, y: 315, opacity: 1, scale: 0.82 };
      case 'show_link':
        return { x: 620, y: 296, opacity: 1, scale: 1 };
      case 'hover_copy':
        return { x: 620, y: 296, opacity: 1, scale: 1 };
      case 'click_copy':
        return { x: 620, y: 296, opacity: 1, scale: 0.82 };
      case 'copied':
        return { x: 620, y: 296, opacity: 1, scale: 1 };
      default:
        return { x: 480, y: 560, opacity: 0, scale: 1 };
    }
  };

  return (
    <div ref={containerRef} className="w-full flex justify-center p-8" style={{ height: (610 * scale) + 64 }}>
      {/* Mask that maintains the original size and clips the zoomed content */}
      <div
        style={{
          width: 960,
          height: 610,
          transform: `scale(${scale})`,
          transformOrigin: "top center",
          flexShrink: 0,
          overflow: "hidden",
          borderRadius: "24px",
        }}
      >
        {/* The zooming camera view */}
        <motion.div
          animate={{
            scale: isMobile && isPopupOpen ? 1.8 : 1,
            y: isMobile && isPopupOpen ? -40 : 0,
          }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-full"
          style={{ transformOrigin: "center center" }}
        >
          <div id="animated-dashboard-mockup" className="flex flex-col w-full h-full rounded-3xl overflow-hidden border border-black/8 shadow-[0_24px_80px_rgba(0,0,0,0.10)] relative" style={{ background: '#fff', transform: 'translate3d(0,0,0)', isolation: 'isolate' }}>
    <div className="flex flex-1 relative rounded-b-3xl overflow-hidden" style={{ transform: 'translate3d(0,0,0)', isolation: 'isolate' }}>
      {/* sidebar */}
      <div className="p-4 flex-shrink-0 h-full" style={{ width: 230 }}>
        <div className="flex flex-col h-full rounded-[28px] overflow-hidden px-5 py-5 bg-white"
          style={{ background: 'linear-gradient(to bottom, #FDFDFD, #F8F9FD)', height: '100%' }}>

          {/* toggle */}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-20 mb-4">
            <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>
          </svg>

          {/* logo */}
          <div className="flex items-center gap-2 mb-6">
            <img src={logoImg} alt="" className="w-6 h-6" />
            <span className="text-[20px] font-normal text-black tracking-tight">miiles</span>
          </div>

          {/* nav */}
          <div className="flex flex-col gap-1">
            {(t("affiliates.navigation", { returnObjects: true }) as { label: string; active: boolean }[]).map((item, index) => (
              <div key={item.label}
                className={`flex items-center gap-3 px-4 py-3 rounded-[22px] text-[13px] cursor-pointer ${
                  item.active
                    ? 'bg-white border border-[#EEEFF2] font-normal text-black shadow-sm'
                    : 'font-light text-black/50'
                }`}>
                {index === 0
                  ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  : index === 2
                  ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21a9 9 0 1 1 9-9c0 1.657-1.343 3-3 3h-1.5a1.5 1.5 0 0 0-1.06 2.56l.06.06a1.5 1.5 0 0 1-1.06 2.56A9 9 0 0 1 12 21z"/><circle cx="8" cy="10" r="0.75"/><circle cx="12" cy="7.5" r="0.75"/><circle cx="16" cy="10" r="0.75"/></svg>
                  : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                }
                {item.label}
              </div>
            ))}
          </div>

          <div className="flex-1" />

          {/* afiliados card — animada */}
          <motion.div
            className="mb-3 rounded-2xl border shadow-sm p-3 cursor-pointer"
            animate={{
              scale: phase === 'click_sidebar' ? 1.04 : 1,
              borderColor: [
                'hover_sidebar',
                'click_sidebar',
                'open_popup',
                'hover_generate',
                'click_generate',
                'show_link',
                'hover_copy',
                'click_copy',
                'copied'
              ].includes(phase) ? '#4059F1' : 'rgba(0,0,0,0.06)',
              boxShadow: [
                'hover_sidebar',
                'click_sidebar',
                'open_popup',
                'hover_generate',
                'click_generate',
                'show_link',
                'hover_copy',
                'click_copy',
                'copied'
              ].includes(phase)
                ? '0 0 0 3px rgba(64,89,241,0.12)'
                : '0 1px 3px rgba(0,0,0,0.06)',
              backgroundColor: '#fff',
            }}
            transition={{ duration: 0.3 }}
          >
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center flex-shrink-0">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M20 12v10H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/>
                  <path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/>
                </svg>
              </div>
              <div>
                <div className="text-[11px] font-normal text-black">{t("affiliates.affiliates")}</div>
                <div className="text-[9px] font-light text-black/40 leading-snug mt-0.5">{t("affiliates.shareCommission")}</div>
              </div>
            </div>
          </motion.div>

          {/* user */}
          <div className="flex items-center gap-2.5 px-1 py-1">
            <img
              src="https://i.pravatar.cc/80?img=47"
              alt={t("affiliates.ariana")}
              className="w-10 h-10 rounded-full object-cover flex-shrink-0"
            />
            <div>
              <div className="text-[13px] font-normal text-black">{t("affiliates.ariana")}</div>
              <div className="text-[10px] text-black/40 font-light">{t("affiliates.proPlan")}</div>
            </div>
          </div>
        </div>
      </div>

      {/* main content */}
      <div className="flex-1 px-8 pb-8 relative" style={{ paddingTop: 72 }}>
        {/* gear — QuickSettings top-right */}
        <div className="absolute top-4 right-4">
          <div className="w-8 h-8 rounded-full bg-white shadow-sm border border-black/6 flex items-center justify-center cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
            </svg>
          </div>
        </div>
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-[22px] font-normal text-black">{t("affiliates.boardsTitle")}</h2>
          <div className="flex items-center gap-2 bg-black text-white rounded-full px-4 py-2 text-[12px] font-light cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
            {t("affiliates.newBoard")}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {(t("affiliates.boards", { returnObjects: true }) as string[]).map((name) => (
            <div key={name}
              className="rounded-[24px] bg-white shadow-md overflow-hidden cursor-pointer flex flex-col justify-end p-5"
              style={{ aspectRatio: '4/3' }}>
              <div className="flex items-center gap-2.5 text-black">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="flex-shrink-0">
                  <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                  <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
                </svg>
                <span className="text-[14px] font-normal truncate">{name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Cursor animado ─────────────────────────────────────────── */}
      <motion.div
        className="absolute pointer-events-none z-30"
        style={{ top: 0, left: 0 }}
        initial={false}
        animate={getCursorPos()}
        transition={{ duration: phase === 'idle' ? 0 : 0.55, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
          <path d="M0 0L0 20L5.5 14.5L9 22L11.5 21L8 13.5L15 13.5L0 0Z" fill="#111" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
        </svg>
      </motion.div>

      {/* ── Popup: link de afiliado (diseño exacto del dashboard) ── */}
      <AnimatePresence>
        {[
          'open_popup',
          'hover_generate',
          'click_generate',
          'show_link',
          'hover_copy',
          'click_copy',
          'copied'
        ].includes(phase) && (
          <motion.div
            key="popup"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 z-20 flex items-center justify-center"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-[28px] shadow-[0_16px_48px_rgba(0,0,0,0.14)] border border-black/6 p-8 text-black relative"
              style={{ width: 380 }}
            >
              {/* Close Button X in top right */}
              <div className="absolute top-6 right-6 text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </div>

              {/* Header */}
              <div className="flex items-start gap-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-black shrink-0 mt-0.5">
                  <path d="M20 12v10H4V12"/>
                  <path d="M22 7H2v5h20V7z"/>
                  <path d="M12 22V7"/>
                  <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>
                  <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>
                </svg>
                <div className="text-left">
                  <h3 className="text-[18px] font-medium text-black tracking-tight leading-none">{t("affiliates.affiliates")}</h3>
                  <p className="text-[12px] font-light text-zinc-400 mt-1.5">{t("affiliates.shareCommission")}</p>
                </div>
              </div>

              {/* Conditionally render: Generate Button or Link Input Box */}
              {['open_popup', 'hover_generate', 'click_generate'].includes(phase) ? (
                <div className="mt-6">
                  <motion.button
                    type="button"
                    animate={{
                      scale: phase === 'click_generate' ? 0.95 : 1,
                      opacity: phase === 'click_generate' ? 0.8 : 1,
                    }}
                    transition={{ duration: 0.12 }}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 text-sm font-normal bg-black text-white border border-white/10 hover:opacity-90 transition-all shadow-sm cursor-pointer"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mr-1">
                      <path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8"/>
                    </svg>
                    {t("affiliates.generateLink")}
                  </motion.button>
                </div>
              ) : (
                <motion.div
                  animate={{
                    scale: phase === 'click_copy' ? 0.98 : 1,
                    backgroundColor: phase === 'copied' ? '#F0FDF4' : '#F4F4F5',
                    borderColor: phase === 'copied' ? '#DCFCE7' : 'transparent',
                  }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center justify-between gap-3 rounded-2xl px-5 py-4 mt-6 mb-4 border border-transparent"
                >
                  <span className="text-[13px] font-normal text-zinc-800 select-none truncate">
                    https://miiles.app/?ref=ariana
                  </span>
                  <motion.button 
                    type="button" 
                    animate={{
                      scale: phase === 'click_copy' ? 0.88 : 1,
                    }}
                    className={`transition-colors shrink-0 p-1 cursor-pointer ${
                      ['hover_copy', 'click_copy'].includes(phase) 
                        ? 'text-zinc-800' 
                        : phase === 'copied' 
                          ? 'text-green-600' 
                          : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    {phase === 'copied' ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="9" y="9" width="13" height="13" rx="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                      </svg>
                    )}
                  </motion.button>
                </motion.div>
              )}

              {/* Centered Footer Text */}
              <p className="text-[12px] font-light text-zinc-400 text-center select-none mt-2">
                {phase === 'copied' 
                  ? t("affiliates.copied") 
                  : ['open_popup', 'hover_generate', 'click_generate'].includes(phase)
                    ? ""
                    : t("affiliates.shareEarn")
                }
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

/* ─── Data ──────────────────────────────────────────────────────────────── */


/* ─── Page ──────────────────────────────────────────────────────────────── */
const Afiliados = () => {
  const smootherRef = useRef<ScrollSmoother | null>(null);
  const { t, i18n } = useTranslation();
  const { isDark } = useTheme();
  const localePath = useLocalePath();
  const lang = langOf(i18n.language);
  const pageUrl = `https://miiles.app/${lang}/afiliados`;
  usePageSeo({ title: t("affiliates.seoTitle"), description: t("affiliates.seoDescription"), robots: "index, follow" });
  useHeadTags({
    canonical: pageUrl,
    alternates: [
      { hreflang: "es", href: "https://miiles.app/es/afiliados" },
      { hreflang: "en", href: "https://miiles.app/en/afiliados" },
      { hreflang: "pt", href: "https://miiles.app/pt/afiliados" },
      { hreflang: "fr", href: "https://miiles.app/fr/afiliados" },
      { hreflang: "x-default", href: "https://miiles.app/es/afiliados" },
    ],
    meta: [
      { attr: "property", key: "og:url", content: pageUrl },
      { attr: "property", key: "og:locale", content: LOCALE_OF[lang].replace("-", "_") },
    ],
  }, [lang]);
  const [proTrialOpen, setProTrialOpen] = useState(false);
  const openProTrial = () => {
    setProTrialOpen(true);
    // Counts the pop-up for the admin user flow; never blocks opening it.
    void supabase.rpc("record_user_flow", { p_session: getFlowSession(), p_route: "trial_popup" }).then(() => {});
  };
  const steps = (t("affiliates.steps", { returnObjects: true }) as { label: string; detail: string }[]).map((step, i) => ({ ...step, icon: [Gift, Link2, Percent, Users][i] }));

  useEffect(() => {
    if (window.location.search.includes("nosmooth")) {
      return;
    }
    smootherRef.current = ScrollSmoother.create({
      wrapper: "#aff-wrapper",
      content: "#aff-content",
      smooth: 1.4,
      effects: true,
    });

    const splits: SplitText[] = [];
    const animated: HTMLElement[] = [];

    const runSplit = () => {
      document.querySelectorAll<HTMLElement>("#aff-content h1, #aff-content h2").forEach((el) => {
        // SplitText reestructura el DOM; si el heading tiene hijos (spans, <br/>)
        // que React controla, React fallará al desmontar (removeChild/insertBefore).
        // Solo dividimos headings de texto plano.
        if (el.children.length > 0 || el.dataset.nosplit !== undefined) return;
        const split = SplitText.create(el, { type: "lines", mask: "lines" });
        splits.push(split);
        gsap.fromTo(split.lines, { yPercent: 110 }, {
          yPercent: 0, duration: 0.5, stagger: 0.04, ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
          onComplete: () => split.lines.forEach(line => {
            if (line.parentElement) line.parentElement.style.overflow = "visible";
          }),
        });
      });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };


    const fontsReady = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
    if (fontsReady) fontsReady.then(runSplit); else runSplit();

    // Fade-in optimizado para tarjetas y elementos data-fade
    document.querySelectorAll<HTMLElement>("[data-fade]").forEach((el) => {
      animated.push(el);
      gsap.fromTo(el, { opacity: 0, y: 12 }, {
        opacity: 1, y: 0, duration: 0.45, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      });
    });

    // La foto de los creadores crece de ~75% a 100% mientras haces scroll.
    // Solo en tablet y desktop; en móvil la foto se muestra siempre al 100%.
    const heroGrow = document.querySelector<HTMLElement>("#aff-content .hero-grow");
    const growMm = gsap.matchMedia();
    if (heroGrow) {
      growMm.add("(min-width: 768px)", () => {
        gsap.fromTo(heroGrow, { scale: 0.75 }, {
          scale: 1, ease: "none",
          scrollTrigger: { trigger: heroGrow, start: "top 96%", end: "top 40%", scrub: 0.4 },
        });
        return () => gsap.set(heroGrow, { clearProps: "transform" });
      });
    }


    // ── EFFECT046 WORD TRANSITION CSS ─────────────────────────────
    const e046Style = document.createElement('style');
    e046Style.id = 'e046-css';
    e046Style.textContent = [
      '.mwg_effect046 { position: relative; background: #fff; color: #000; overflow: clip; }',
      '.dark .mwg_effect046 { background: #0E0E10; color: #fff; }',
      '.mwg_effect046 .pin-height { height: auto; padding: 16vh 0 6vh 0; }',
      '.mwg_effect046 .container-pin { display: flex; flex-direction: column; justify-content: center; width: 100%; padding-left: 8vw; }',
      '.mwg_effect046 .sentence { width: 85%; max-width: 1200px; font-family: "Manrope", sans-serif; font-size: 6.5vw; line-height: 1.0; font-weight: 500; letter-spacing: -0.04em; text-align: left; }',
      '.mwg_effect046 .sentence .word { display: inline-block; margin-right: 0.3em; }',
      '.mwg_effect046 .sentence .letter { display: inline-block; clip-path: polygon(-30% -50%, 130% -50%, 130% 120%, -30% 120%); }',
      '.mwg_effect046 .sentence .letter > span { display: inline-block; transform: translateY(130%); }',
      '@media (max-width: 768px) {',
      '  .mwg_effect046 .pin-height { height: auto; padding: 12vh 0 2vh 0; }',
      '  .mwg_effect046 .container-pin { height: auto; padding-left: 6vw; }',
      '  .mwg_effect046 .sentence { font-size: 8vw; width: 90%; line-height: 1.05; }',
      '  .mwg_effect046 .sentence .letter > span { transform: none !important; }',
      '}'
    ].join('');
    document.head.appendChild(e046Style);

    // ── EFFECT046 WORD TRANSITION ANIMATION ───────────────────────
    const e046Root = document.querySelector<HTMLElement>('.mwg_effect046');
    if (e046Root) {
      const sentenceEl = e046Root.querySelector<HTMLElement>('.sentence');
      if (sentenceEl) {
        const letters = sentenceEl.querySelectorAll<HTMLElement>('.letter > span');
        const pinHeight = e046Root.querySelector<HTMLElement>('.pin-height');
        const container = e046Root.querySelector<HTMLElement>('.container-pin');
        
        if (pinHeight && container && letters.length > 0) {
          const lettersArray = Array.from(letters);
          for (let i = lettersArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lettersArray[i], lettersArray[j]] = [lettersArray[j], lettersArray[i]];
          }
          
          gsap.to(lettersArray, {
            y: '0%',
            ease: 'power4.inOut',
            duration: 0.8,
            stagger: 0.015,
            scrollTrigger: {
              trigger: container,
              start: 'top 80%',
            }
          });
        }
      }
    }

    // ── H104 SCROLL TEXT CSS ─────────────────────────────────────
    const h104Style = document.createElement('style');
    h104Style.id = 'h104-css';
    h104Style.textContent = [
      '.mwg-h104 .h104-pin{height:500vh}',
      '.mwg-h104 .h104-container{height:100vh;display:flex;align-items:center;overflow:hidden}',
      '.mwg-h104 svg{display:block;width:120%;height:auto;overflow:visible;margin:8vw 0 0 -10%}',
      '.mwg-h104 text{font-family:"Manrope",sans-serif;font-weight:300}',
    ].join('');
    document.head.appendChild(h104Style);

    // ── H104 SCROLL TEXT ANIMATION ────────────────────────────────
    const h104Root = document.querySelector<HTMLElement>('.mwg-h104');
    if (h104Root) {
      const runH104 = () => {
        const pinEl       = h104Root.querySelector<HTMLElement>('.h104-pin');
        const containerEl = h104Root.querySelector<HTMLElement>('.h104-container');
        const svgLine     = h104Root.querySelector<SVGPathElement>('#h104-line');
        const trackEl     = h104Root.querySelector<SVGGElement>('#h104-track');
        if (!pinEl || !containerEl || !svgLine || !trackEl) return;

        const GAP = 90;
        const IMG_HEIGHT = 300;
        // Tramo visible del recorrido, en fracción del ancho de pantalla: al entrar,
        // el primer elemento (la flecha) ya está a la vista y "Empieza" casi completa;
        // al salir, la última palabra ("hoy") queda cerca del borde izquierdo.
        const START_SCREEN_X = 0.225;
        const END_SCREEN_X = 0.075;

        type TextSeg = { type: 'text'; el: SVGElement; textPath: SVGTextPathElement; size: number };
        type ImgSeg  = { type: 'image'; el: SVGImageElement; size: number; width: number; height: number };
        type Seg = TextSeg | ImgSeg;

        let segs: Seg[] = [];
        let totalLen = 0;
        let scrollProg = 0;
        let progStart = 0;
        let progEnd = 1;
        // Largo de la línea recta. Las posiciones se calculan sobre este largo fijo:
        // si dependieran del largo actual (que crece con la onda), todo se
        // deslizaría solo cada vez que la onda se curva o se aplana.
        let baseLen = 0;

        const morphTl = gsap.timeline({ paused: true })
          .to(svgLine, { morphSVG: '#h104-wave', duration: 1, ease: 'none' } as gsap.TweenVars);

        const amplitude = { value: 0 };
        const amplitudeTo = gsap.quickTo(amplitude, 'value', {
          duration: 1, ease: 'power2',
          onUpdate: () => {
            morphTl.progress(gsap.utils.clamp(0, 1, amplitude.value / 50));
            h104Update();
          },
        });

        const measureTw = (el: Element, content: string) => {
          const fs = parseFloat((el as SVGTextElement).getAttribute('font-size') || '350');
          const cv = document.createElement('canvas');
          const ctx = cv.getContext('2d')!;
          ctx.font = `300 ${fs}px Manrope, sans-serif`;
          return ctx.measureText(content).width;
        };

        const sizeImages = () =>
          Promise.all(
            Array.from(trackEl.querySelectorAll<SVGImageElement>('image')).map(imgEl =>
              new Promise<void>(resolve => {
                const probe = new Image();
                const apply = () => {
                  const w = Math.round(IMG_HEIGHT * probe.naturalWidth / probe.naturalHeight);
                  imgEl.setAttribute('width', String(w));
                  imgEl.setAttribute('height', String(IMG_HEIGHT));
                  resolve();
                };
                probe.onload = apply;
                probe.onerror = () => resolve();
                probe.src = imgEl.getAttribute('href') || '';
                if (probe.complete && probe.naturalWidth) apply();
              })
            )
          );

        const measureSegs = () => {
          segs = Array.from(trackEl.children).map(el => {
            if (el.tagName.toLowerCase() === 'image') {
              const w = +(el.getAttribute('width') || '0');
              const h = +(el.getAttribute('height') || '0');
              return { type: 'image' as const, el: el as SVGImageElement, size: w, width: w, height: h };
            }
            const tp = el.querySelector('textPath')!;
            return { type: 'text' as const, el: el as SVGElement, textPath: tp as SVGTextPathElement, size: measureTw(el, tp.textContent || '') };
          });
          totalLen = segs.reduce((s, seg, i) => s + seg.size + (i < segs.length - 1 ? GAP : 0), 0);
          baseLen = svgLine.getTotalLength();
        };

        // Convierte las posiciones deseadas en pantalla al progreso del recorrido.
        const computeRange = () => {
          const svgEl = containerEl.querySelector<SVGSVGElement>('svg');
          if (!svgEl) return;
          const rect = svgEl.getBoundingClientRect();
          const vbWidth = svgEl.viewBox.baseVal.width || rect.width;
          const toPath = (fraction: number) => ((window.innerWidth * fraction - rect.left) / rect.width) * vbWidth;
          const pl = baseLen;
          const span = pl + totalLen;
          let offset = 0;
          let lastTextOffset = 0;
          segs.forEach((seg) => {
            if (seg.type === 'text') lastTextOffset = offset;
            offset += seg.size + GAP;
          });
          progStart = gsap.utils.clamp(0, 1, (pl - toPath(START_SCREEN_X)) / span);
          progEnd = gsap.utils.clamp(progStart, 1, (pl + lastTextOffset - toPath(END_SCREEN_X)) / span);
        };

        const placeImageOnPath = (el: SVGImageElement, len: number, width: number, height: number) => {
          const pl = svgLine.getTotalLength();
          if (len < -width || len > pl + width) { el.style.opacity = '0'; return; }
          el.style.opacity = '1';
          // Fuera de los extremos de la línea, la imagen sigue en la dirección del
          // extremo en lugar de quedarse frenada en la orilla.
          const clamped = gsap.utils.clamp(0, pl, len);
          const a = svgLine.getPointAtLength(clamped === pl ? pl - 1 : clamped);
          const b = svgLine.getPointAtLength(clamped === pl ? pl : clamped + 1);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const norm = Math.hypot(dx, dy) || 1;
          const base = svgLine.getPointAtLength(clamped);
          const extra = len - clamped;
          const x = base.x + (dx / norm) * extra;
          const y = base.y + (dy / norm) * extra;
          const angle = Math.atan2(dy, dx) * 180 / Math.PI;
          el.setAttribute('x', String(x - width / 2));
          el.setAttribute('y', String(y - height));
          el.setAttribute('transform', `rotate(${angle} ${x} ${y})`);
        };

        const h104Update = () => {
          const pl = svgLine.getTotalLength();
          const prog = progStart + scrollProg * (progEnd - progStart);
          let cursor = baseLen + totalLen - prog * (baseLen + totalLen);
          for (let i = segs.length - 1; i >= 0; i--) {
            const seg = segs[i];
            cursor -= seg.size;
            if (seg.type === 'image') {
              placeImageOnPath(seg.el, cursor + seg.size / 2, seg.width, seg.height);
            } else {
              seg.textPath.setAttribute('startOffset', String(cursor));
              seg.el.style.opacity = (cursor >= pl || cursor + seg.size <= 0) ? '0' : '1';
            }
            cursor -= GAP;
          }
        };

        // La onda depende solo de la velocidad del scroll: a 3000 px/s llega a la
        // curva completa y vuelve a recta sola al detenerse.
        const setAmplitudeFromVelocity = (velocity: number) => {
          amplitudeTo(gsap.utils.clamp(0, 50, Math.abs(velocity) / 60));
        };

        sizeImages().then(() => {
          measureSegs();
          computeRange();
          h104Update();

          ScrollTrigger.create({
            trigger: pinEl,
            start: 'top top',
            end: 'bottom bottom',
            pin: containerEl,
            scrub: 1,
            invalidateOnRefresh: true,
            onRefresh: () => { computeRange(); h104Update(); },
            onUpdate: self => {
              setAmplitudeFromVelocity(self.getVelocity());
              scrollProg = self.progress;
              h104Update();
            },
            onScrubComplete: () => amplitudeTo(0),
          });

          ScrollTrigger.refresh();
        });
      };

      const df = document as Document & { fonts?: { ready: Promise<unknown>; load: (f: string) => Promise<unknown> } };
      if (df.fonts) {
        Promise.all([df.fonts.ready, df.fonts.load('300 350px Manrope')]).then(runH104);
      } else {
        runH104();
      }
    }

    return () => {
      splits.forEach((s) => { try { s.revert(); } catch { /* noop */ } });
      smootherRef.current?.kill();
      ScrollTrigger.getAll().forEach((t) => t.kill());
      growMm.revert();
      gsap.set(animated, { clearProps: "all" });

      document.getElementById('e046-css')?.remove();
      document.getElementById('h104-css')?.remove();
    };
  }, []);


  return (
    <>
      <LandingNavbar />

      <div id="aff-wrapper" style={{ overflow: "hidden", position: "fixed", width: "100%", height: "100%", top: 0, left: 0 }}>
        <div id="aff-content" className="bg-white text-black dark:bg-[#0E0E10] dark:text-white font-sans overflow-hidden">

          {/* ── HERO ───────────────────────────────────────────────────── */}
          <section className="min-h-[90vh] flex flex-col items-center justify-center text-center px-6 pt-48 md:pt-56 pb-16 relative overflow-hidden">
            {/* Dotted Gradient Background */}
            <div 
              className="absolute inset-0 pointer-events-none z-0"
              style={{
                background: isDark
                  ? "radial-gradient(circle at center, rgba(255,255,255,0.02) 0%, rgba(200, 196, 220, 0.16) 59%, rgba(255,255,255,0.02) 100%)"
                  : "radial-gradient(circle at center, #FFFFFF 0%, rgba(140, 134, 162, 0.15) 59%, #FFFFFF 100%)",
                maskImage: "radial-gradient(circle, black 1px, transparent 1.5px)",
                WebkitMaskImage: "radial-gradient(circle, black 1px, transparent 1.5px)",
                maskSize: "16px 16px",
                WebkitMaskSize: "16px 16px",
              }}
            />

            <div className="relative z-10 w-full flex flex-col items-center justify-center">
              <h1 className="text-5xl md:text-7xl lg:text-[90px] font-normal leading-[1.05] tracking-tight mb-8 max-w-4xl mx-auto">
              <span className="block"><span style={{ fontFamily: "'Welth Catritz', serif", fontStyle: "italic", marginRight: "0.07em" }} className="font-light">{t("affiliates.headlineAccent")}</span>{" "}{t("affiliates.headlineMid")}<br className="hidden md:block" />{t("affiliates.headlineAfter")}</span>
            </h1>

            <p data-fade className="text-[17px] md:text-xl font-light text-black dark:text-white max-w-xl mx-auto mb-10 leading-relaxed px-2 md:px-0">
              {t("affiliates.heroBefore")}<strong className="text-black dark:text-white font-normal">{t("affiliates.commission")}</strong>{t("affiliates.heroAfter")}
            </p>

            <div data-fade className="flex items-center justify-center gap-4 flex-wrap">
              <button
                type="button"
                onClick={openProTrial}
                className="px-8 py-4 rounded-full bg-black text-white dark:bg-white dark:text-black text-[15px] font-normal hover:-translate-y-2 transition-transform duration-300 flex items-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C12.3 8.8 15.2 11.7 24 12C15.2 12.3 12.3 15.2 12 24C11.7 15.2 8.8 12.3 0 12C8.8 11.7 11.7 8.8 12 0Z" /></svg>
                {t("affiliates.getPro")}
              </button>
            </div>

            {/* BRAND CAROUSEL */}
            <div data-fade className="w-full mt-16 md:mt-24 mb-4 overflow-hidden relative z-10">
              <h4 className="text-center text-xs font-light text-black/80 dark:text-white/70 mb-8 tracking-widest">
                {t("affiliates.trustedBy")}
              </h4>
              {/* 3 logos que cambian a los 3 siguientes (antes era un carrusel que se trababa) */}
              <div className="px-[8%] md:px-[22%] max-w-7xl mx-auto">
                <LogosRotativos imgClassName="opacity-60 dark:[filter:invert(1)_brightness(1.8)]" />
              </div>
            </div>

            {/* Hero Image */}
            <div data-fade className="mt-16 w-full max-w-[85vw]">
              <div className="hero-grow rounded-3xl overflow-hidden border border-black/8 shadow-[0_24px_80px_rgba(0,0,0,0.08)] bg-zinc-50 aspect-[16/9] w-full max-w-full">
                <img
                  src={creadoresHeroImg}
                  alt={t("affiliates.heroAlt")}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>
            </div>
            </div>
          </section>

          {/* ── EFFECT046 WORD TRANSITIONS ────────────────────────────── */}
          <section className="mwg_effect046">
            <div className="pin-height">
              <div className="container-pin">
                <p className="sentence">
                  {t("affiliates.mission")
                    .split(' ')
                    .map((word, wIdx) => (
                      <span key={wIdx} className="word">
                        {word.split('').map((char, cIdx) => (
                          <span key={cIdx} className="letter">
                            <span>{char}</span>
                          </span>
                        ))}
                      </span>
                    ))
                  }
                </p>
              </div>
            </div>
          </section>

          {/* ── 3 COLUMNAS CON IMAGEN AL FONDO ───────────────────────────── */}
          <section className="pt-8 pb-24 md:pt-12 md:pb-24 px-6 bg-white dark:bg-[#0E0E10]">
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(
                  t("affiliates.buildCards", { returnObjects: true }) as {
                    title: string;
                    desc: string;
                    image: string;
                    alt: string;
                  }[]
                ).map((item) => (
                  <article
                    key={item.title}
                    className="flex flex-col rounded-[24px] bg-gradient-to-b from-[#FDFDFD] to-[#F8F9FD] dark:from-[#18181B] dark:to-[#141417] overflow-hidden"
                  >
                    <div className="px-7 pt-7">
                      <h3 className="text-3xl md:text-[34px] font-normal tracking-tight leading-tight text-black dark:text-white">{item.title}</h3>
                      <p className="mt-4 text-[15px] font-light leading-relaxed text-black/75 dark:text-white/70">{item.desc}</p>
                    </div>
                    <div className="mt-auto pt-6">
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        width={1194}
                        height={1500}
                        className="block w-full h-auto object-contain"
                      />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* ── TÍTULO INTERMEDIO ──────────────────────────────────────── */}
          <section className="pt-12 pb-12 md:pt-24 md:pb-12 px-6 bg-white dark:bg-[#0E0E10] text-center">
            <div className="max-w-4xl mx-auto" data-fade>
              <h2 className="text-4xl md:text-6xl font-normal leading-[1.3] tracking-tight pb-2">
                {t("affiliates.aiBefore")}<span style={{ fontFamily: "'Welth Catritz', serif", overflow: 'visible' }} className="pr-1 italic tracking-normal font-light">{t("affiliates.aiPower")}</span><br />
                {t("affiliates.aiAfter")}
              </h2>
            </div>
          </section>

          {/* ── DEMO: PORTAFOLIO CREADO CON MIILES ─────────────────────── */}
          <section className="py-12 md:py-32 px-6 bg-white dark:bg-[#0E0E10]">
            <div className="max-w-5xl mx-auto">
              <div data-fade>
                <PortfolioDemo />
              </div>
            </div>
          </section>

          {/* ── CÓMO FUNCIONA + DASHBOARD MOCKUP ───────────────────────── */}
          <section id="como-funciona" className="py-20 md:py-48 px-6 scroll-mt-24">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-20">
                <h2 className="text-4xl md:text-6xl font-normal leading-[1.3] tracking-tight pb-2">
                  {t("affiliates.anyBefore")}<br className="hidden md:block" /> <span style={{ fontFamily: "'Welth Catritz', serif", overflow: 'visible' }} className="pr-1 italic tracking-normal font-light">{t("affiliates.any")}</span>{t("affiliates.anyAfter")}
                </h2>
                <div data-fade className="text-[15px] font-normal text-zinc-600 dark:text-white/60 mt-6 max-w-lg mx-auto flex flex-col md:flex-row items-center justify-center gap-3 md:gap-6">
                  <div>
                    <Check className="w-4 h-4 inline-block mr-1.5 text-black dark:text-white" strokeWidth={3} />
                    <span>{t("affiliates.noForms")}</span>
                  </div>
                  <div>
                    <Check className="w-4 h-4 inline-block mr-1.5 text-black dark:text-white" strokeWidth={3} />
                    <span>{t("affiliates.noWaiting")}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-16">
                {([1, 2] as const).map((n) => {
                  const rawItems = t(`affiliates.phases.phase${n}Items`, { returnObjects: true });
                  const items: { title: string; desc: string }[] = Array.isArray(rawItems)
                    ? rawItems.map((i: unknown) => (typeof i === "string" ? { title: i, desc: "" } : (i as { title: string; desc: string })))
                    : [];
                  const isTwo = n === 2;
                  // La Fase 1 va resaltada en negro
                  const dark = n === 1;
                  return (
                    <div
                      key={n}
                      data-fade
                      className={`rounded-3xl p-8 md:p-10 transition-all duration-300 hover:-translate-y-2 ${dark ? 'bg-black text-white dark:bg-white dark:text-black' : 'border border-black/8 dark:border-white/10 hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)] dark:hover:shadow-none'}`}
                    >
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-normal ${isTwo ? 'bg-miiles-pink-light text-black' : 'bg-miiles-blue-light text-miiles-blue'}`}>
                        {t(`affiliates.phases.phase${n}`)}
                      </span>
                      <div className="mt-4 text-3xl font-normal tracking-tight">{t(`affiliates.phases.phase${n}Title`)}</div>
                      {/* Subtítulo: para quién es cada fase */}
                      <p className={`mt-3 text-sm font-light ${dark ? 'text-white/60 dark:text-black/55' : 'text-gray-500 dark:text-white/60'}`}>{t(`affiliates.phases.phase${n}Note`)}</p>
                      <ul className="mt-6 space-y-4">
                        {items.map((b) => (
                          <li key={b.title} className="flex items-start gap-3 text-[15px] font-light">
                            <Check className={`w-4 h-4 mt-1 shrink-0 ${dark ? 'text-white/50 dark:text-black/50' : 'text-black dark:text-white'}`} strokeWidth={3} />
                            <span>
                              {b.title}
                              {b.desc && <span className={`block text-[13px] font-light mt-1 ${dark ? 'text-white/55 dark:text-black/55' : 'text-zinc-500 dark:text-white/55'}`}>{b.desc}</span>}
                            </span>
                          </li>
                        ))}
                        {isTwo && (
                          <li className="flex items-start gap-3 text-[15px] font-normal">
                            <Check className="w-4 h-4 mt-1 shrink-0 text-miiles-pink" strokeWidth={3} />
                            <span>
                              <span className="text-miiles-pink">{t("affiliates.phases.bonus")}</span>
                              <span className={`block text-[13px] font-light mt-1 ${dark ? 'text-white/55 dark:text-black/55' : 'text-zinc-500 dark:text-white/55'}`}>{t("affiliates.phases.bonusDesc")}</span>
                            </span>
                          </li>
                        )}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {/* Dashboard mockup */}
              <div data-fade>
                <AnimatedDashboardMockup />
              </div>
            </div>
          </section>

          {/* ── TESTIMONIOS (mismo bloque que en el home) ── */}
          <TestimoniosCreadores />

          {/* ── H104 HORIZONTAL SCROLL TEXT (DESKTOP) ─────────────────────────── */}
          <div className="mwg-h104 hidden md:block" style={{ background: isDark ? '#0E0E10' : '#fff' }}>
            <div className="h104-pin">
              <div className="h104-container">
                <svg width="2577" height="391" viewBox="0 0 2577 391" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <clipPath id="h104-round-clip" clipPathUnits="objectBoundingBox">
                      <rect width="1" height="1" rx=".08" ry=".08" />
                    </clipPath>
                  </defs>
                  <path id="h104-line" d="M0 195H644H1288H1932H2576" />
                  <path id="h104-wave" d="M0.21875 190.5C0.21875 190.5 382.004 0.5 644.219 0.5C906.434 0.5 1051.3 78.1239 1288.22 190.5C1531.72 306 1668.87 390.5 1932.22 390.5C2195.57 390.5 2576.22 190.5 2576.22 190.5" style={{ opacity: 0 }} />
                  <g id="h104-track">
                    <image href="/afiliados/arrow.webp" height={300} clipPath="url(#h104-round-clip)" />
                    <text className="h104-seg" fill={isDark ? "white" : "black"} fontSize={350}>
                      <textPath href="#h104-line" textAnchor="start">{t("affiliates.start")}</textPath>
                    </text>
                    <image href="/afiliados/estrella.webp" height={300} clipPath="url(#h104-round-clip)" />
                    <text className="h104-seg" fill={isDark ? "white" : "black"} fontSize={350}>
                      <textPath href="#h104-line" textAnchor="start">{t("affiliates.journey")}</textPath>
                    </text>
                    <image href="/afiliados/sonrisa.webp" height={300} clipPath="url(#h104-round-clip)" />
                    <text className="h104-seg" fill={isDark ? "white" : "black"} fontSize={350}>
                      <textPath href="#h104-line" textAnchor="start">{t("affiliates.today")}</textPath>
                    </text>
                    <image href="/afiliados/group18.webp" height={300} clipPath="url(#h104-round-clip)" />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* ── MOBILE CTA SECTION ─────────────────────────── */}
          <div className="block md:hidden py-20 px-6 text-center bg-white dark:bg-[#0E0E10] border-t border-black/5 dark:border-white/5">
            <div className="max-w-md mx-auto flex flex-col items-center">
              <h2 className="text-3xl font-normal leading-tight tracking-tight mb-8">
                {t("affiliates.mobileBefore")}<span style={{ fontFamily: "'Welth Catritz', serif", overflow: 'visible' }} className="pr-1 italic tracking-normal font-light">{t("affiliates.mobileAccent")}</span>
              </h2>
              <button
                type="button"
                onClick={openProTrial}
                className="px-8 py-4 rounded-full bg-black text-white dark:bg-white dark:text-black text-[15px] font-normal inline-flex items-center justify-center gap-2 hover:-translate-y-1 transition-transform duration-300"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C12.3 8.8 15.2 11.7 24 12C15.2 12.3 12.3 15.2 12 24C11.7 15.2 8.8 12.3 0 12C8.8 11.7 11.7 8.8 12 0Z" />
                </svg>
                {t("affiliates.getPro")}
              </button>
            </div>
          </div>

          <LandingFooter themed />
        </div>
      </div>
      <ProTrialDialog open={proTrialOpen} onOpenChange={setProTrialOpen} />
    </>
  );
};

export default Afiliados;
