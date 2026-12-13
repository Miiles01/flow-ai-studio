/*
  Testimonios de creadores: el video de una creadora usando Miiles al centro y sus reseñas como
  tarjetas blancas dispersas alrededor (sombra ligera y una mancha de color suave abajo).
  Se usa en el home y en Afiliados (mismo componente). El video vive en wearemiiles.com.
  Las reseñas van en RESENAS (abajo); si la lista está vacía, solo se ve el video.
*/
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

const VIDEO = "https://wearemiiles.com/studio/testimonios/creadora-canva.mp4";
const POSTER = "https://wearemiiles.com/studio/testimonios/creadora-canva.jpg";
// Autora del video (su reel original en Instagram)
const VIDEO_AUTORA = { usuario: "@soyariannyzam", url: "https://www.instagram.com/reel/DgZFJAUxot1/" };

export type Resena = { texto: string; nombre: string; rol?: string; foto?: string; url?: string };

/** Reseñas reales de creadores (texto en el idioma en que la escribieron). */
export const RESENAS: Resena[] = [
  { texto: "Yo hice mi portafolio y me encantó, le seguiré poniendo unos detallitos más para que esté mucho mejor.", nombre: "@dulverdee", rol: "Creadora UGC", foto: "/testimonios/dulverdee.jpg", url: "https://www.instagram.com/dulverdee/" },
  { texto: "¡Así puedes crear uno rápido, profesional y atractivo para presentar tu contenido a las marcas! 💗", nombre: "@soyariannyzam", rol: "Creadora UGC", foto: "/testimonios/soyariannyzam.jpg", url: "https://www.instagram.com/soyariannyzam/" },
  { texto: "Queee ???? Me encanta, buenísima 🙌", nombre: "@jennys_ideas", rol: "Instagram" },
  { texto: "Wow me encantaaaaaaa", nombre: "@jackyalegria", rol: "Instagram" },
];

// Mancha de color de cada tarjeta (se repiten en orden)
const MANCHAS = [
  "radial-gradient(60% 70% at 70% 100%, rgba(245,226,122,0.75), transparent 70%)",
  "radial-gradient(60% 70% at 30% 100%, rgba(157,179,245,0.7), transparent 70%), radial-gradient(50% 60% at 80% 100%, rgba(140,200,215,0.6), transparent 70%)",
  "radial-gradient(60% 70% at 65% 100%, rgba(252,181,185,0.8), transparent 70%)",
  "radial-gradient(60% 70% at 40% 100%, rgba(170,220,170,0.7), transparent 70%)",
];

function Tarjeta({ r, i, isDark, style }: { r: Resena; i: number; isDark: boolean; style?: CSSProperties }) {
  return (
    <figure
      className={`relative overflow-hidden rounded-[28px] p-6 md:p-7 ${isDark ? "bg-[#1A1A1C] ring-1 ring-white/10" : "bg-white shadow-[0_18px_50px_-20px_rgba(17,17,26,0.18)]"}`}
      style={style}
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 blur-2xl" style={{ background: MANCHAS[i % MANCHAS.length], opacity: isDark ? 0.45 : 1 }} />
      <blockquote className="relative text-[17px] font-normal leading-snug tracking-tight text-black dark:text-white md:text-[19px]">“{r.texto}”</blockquote>
      <figcaption className="relative mt-6 flex items-center gap-3">
        {r.foto
          ? <img src={r.foto} alt="" className="h-10 w-10 rounded-full object-cover" />
          : <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-sm text-white dark:bg-white dark:text-black">{r.nombre.replace("@", "").charAt(0).toUpperCase()}</span>}
        <span>
          {r.url
            ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="block text-sm text-black underline-offset-2 hover:underline dark:text-white">{r.nombre}</a>
            : <span className="block text-sm text-black dark:text-white">{r.nombre}</span>}
          {r.rol && <span className="block text-xs font-light text-black/50 dark:text-white/50">{r.rol}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

export default function TestimoniosCreadores({ resenas = RESENAS }: { resenas?: Resena[] }) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const video = useRef<HTMLVideoElement>(null);
  const [mudo, setMudo] = useState(true);
  const [pausado, setPausado] = useState(true);

  // se reproduce solo cuando está a la vista (sin sonido, como en redes)
  useEffect(() => {
    const v = video.current; if (!v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
    }, { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const alternarSonido = () => { const v = video.current; if (!v) return; v.muted = !v.muted; setMudo(v.muted); if (v.paused) v.play().catch(() => {}); };
  const alternarPausa = () => { const v = video.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); };

  // reseñas repartidas: izquierda (0, 2…) y derecha (1, 3…), a distintas alturas
  const izq = resenas.filter((_, i) => i % 2 === 0);
  const der = resenas.filter((_, i) => i % 2 === 1);
  const boton = "flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black backdrop-blur transition-colors hover:bg-white";

  return (
    <section
      aria-labelledby="testimonios-titulo"
      className="relative z-10 w-full overflow-hidden px-6 py-20 md:py-32"
      // mismo fondo que Arquitectura algorítmica: degradado + puntos
      style={{ background: isDark ? "linear-gradient(180deg, #121212 0%, #0A0A0A 100%)" : "linear-gradient(180deg, #FDFDFD 0%, #F8F9FD 100%)" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? "radial-gradient(circle at center, #2A2A2A 0%, rgba(140, 134, 162, 0.15) 59%, #121212 100%)"
            : "radial-gradient(circle at center, #FFFFFF 0%, rgba(140, 134, 162, 0.15) 59%, #FFFFFF 100%)",
          maskImage: "radial-gradient(circle, black 1px, transparent 1.5px)",
          maskSize: "20px 20px",
          WebkitMaskImage: "radial-gradient(circle, black 1px, transparent 1.5px)",
          WebkitMaskSize: "20px 20px",
        }}
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-light tracking-widest text-black/60 dark:text-white/60">{t("home.testimonios.eyebrow")}</p>
          <h2 id="testimonios-titulo" className="mt-4 text-4xl font-normal leading-[1.1] tracking-tight text-black dark:text-white md:text-6xl [text-wrap:balance]">
            {t("home.testimonios.title_1")}{" "}
            <span style={{ fontFamily: "'Welth Catritz', serif" }} className="italic font-light pr-1">{t("home.testimonios.title_accent")}</span>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base font-light leading-relaxed text-black/70 dark:text-white/70 md:text-lg">{t("home.testimonios.text")}</p>
        </div>

        <div className={`mt-14 grid items-start gap-6 md:mt-20 ${resenas.length ? "md:grid-cols-[1fr_minmax(0,340px)_1fr] md:gap-8" : ""}`}>
          {resenas.length > 0 && (
            <div className="hidden flex-col gap-8 md:flex md:pt-10">
              {izq.map((r, k) => <Tarjeta key={r.nombre + k} r={r} i={k * 2} isDark={isDark} style={{ transform: `translateX(${k % 2 ? 36 : 0}px)` }} />)}
            </div>
          )}

          <div className="relative mx-auto w-full max-w-[340px]">
            <div className="relative aspect-[9/16] overflow-hidden rounded-[28px] bg-black ring-1 ring-[#E5E7EB] dark:ring-white/10">
              <video
                ref={video}
                src={VIDEO}
                poster={POSTER}
                muted
                loop
                playsInline
                preload="metadata"
                onPlay={() => setPausado(false)}
                onPause={() => setPausado(true)}
                aria-label={t("home.testimonios.video_label")}
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-4 right-4 flex gap-2">
                <button type="button" onClick={alternarPausa} className={boton} aria-label={pausado ? t("home.testimonios.play") : t("home.testimonios.pause")}>
                  {pausado ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
                <button type="button" onClick={alternarSonido} className={boton} aria-label={mudo ? t("home.testimonios.unmute") : t("home.testimonios.mute")}>
                  {mudo ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <p className="mt-4 text-center text-xs font-light text-black/50 dark:text-white/50">
              <a href={VIDEO_AUTORA.url} target="_blank" rel="noopener noreferrer" className="text-black underline-offset-2 hover:underline dark:text-white">{VIDEO_AUTORA.usuario}</a>
              {" · "}{t("home.testimonios.caption")}
            </p>
          </div>

          {resenas.length > 0 && (
            <div className="hidden flex-col gap-8 md:flex md:pt-40">
              {der.map((r, k) => <Tarjeta key={r.nombre + k} r={r} i={k * 2 + 1} isDark={isDark} style={{ transform: `translateX(${k % 2 ? -36 : 0}px)` }} />)}
            </div>
          )}

          {/* En celular: las tarjetas en fila deslizable debajo del video */}
          {resenas.length > 0 && (
            <div className="scrollbar-hide -mx-6 flex snap-x gap-4 overflow-x-auto px-6 pb-6 md:hidden">
              {resenas.map((r, i) => <div key={r.nombre + i} className="w-[80%] shrink-0 snap-center"><Tarjeta r={r} i={i} isDark={isDark} /></div>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
