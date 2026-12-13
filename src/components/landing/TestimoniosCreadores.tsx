/*
  Testimonios de creadores: el video de una creadora usando Miiles y, cuando lleguen, sus reseñas.
  Se usa en el home y en Afiliados (mismo componente). El video vive en wearemiiles.com para no
  cargar el repo de la app.
*/
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

const VIDEO = "https://wearemiiles.com/studio/testimonios/creadora-canva.mp4";
const POSTER = "https://wearemiiles.com/studio/testimonios/creadora-canva.jpg";

export type Resena = { texto: string; nombre: string; rol?: string; foto?: string };

export default function TestimoniosCreadores({ resenas = [] }: { resenas?: Resena[] }) {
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
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:gap-20">
        <div>
          <p className="text-xs font-light tracking-widest text-black/60 dark:text-white/60">{t("home.testimonios.eyebrow")}</p>
          <h2 id="testimonios-titulo" className="mt-4 text-4xl font-normal leading-[1.1] tracking-tight text-black dark:text-white md:text-6xl [text-wrap:balance]">
            {t("home.testimonios.title_1")}{" "}
            <span style={{ fontFamily: "'Welth Catritz', serif" }} className="italic font-light pr-1">{t("home.testimonios.title_accent")}</span>
          </h2>
          <p className="mt-6 max-w-lg text-base font-light leading-relaxed text-black/70 dark:text-white/70 md:text-lg">{t("home.testimonios.text")}</p>

          {resenas.length > 0 && (
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {resenas.map((r) => (
                <figure key={r.nombre + r.texto} className="rounded-[24px] bg-white p-6 ring-1 ring-[#E5E7EB] dark:bg-white/5 dark:ring-white/10">
                  <blockquote className="text-[15px] font-light leading-relaxed text-black/80 dark:text-white/80">“{r.texto}”</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3">
                    {r.foto && <img src={r.foto} alt="" className="h-9 w-9 rounded-full object-cover" />}
                    <span><span className="block text-sm text-black dark:text-white">{r.nombre}</span>{r.rol && <span className="block text-xs font-light text-black/50 dark:text-white/50">{r.rol}</span>}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>

        <div className="relative mx-auto w-full max-w-[380px]">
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
          <p className="mt-4 text-center text-xs font-light text-black/50 dark:text-white/50">{t("home.testimonios.caption")}</p>
        </div>
      </div>
    </section>
  );
}
