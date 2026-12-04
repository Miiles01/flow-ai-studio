import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LandingNavbar from "@/components/LandingNavbar";
import LandingFooter from "@/components/LandingFooter";

// Las 8 piezas del carrusel «Mi trabajo» de UGC V17 (4 videos + 4 fotos).
const PIEZAS = [
  { tipo: "video", src: "/ugc-v17/media/video-1.mp4", poster: "/ugc-v17/media/poster-1.jpg", alt: "Unboxing" },
  { tipo: "foto", src: "/ugc-v17/media/selfie-montana.jpg", alt: "Selfie en la montaña" },
  { tipo: "video", src: "/ugc-v17/media/video-4.mp4", poster: "/ugc-v17/media/poster-4.jpg", alt: "Skincare" },
  { tipo: "foto", src: "/ugc-v17/media/banca-montana.jpg", alt: "Banca frente a las montañas" },
  { tipo: "foto", src: "/ugc-v17/media/lancha.jpg", alt: "Lancha al atardecer" },
  { tipo: "video", src: "/ugc-v17/media/video-2.mp4", poster: "/ugc-v17/media/poster-2.jpg", alt: "Unboxing" },
  { tipo: "foto", src: "/ugc-v17/media/lirios.jpg", alt: "Entre hojas de lirio" },
  { tipo: "video", src: "/ugc-v17/media/video-3.mp4", poster: "/ugc-v17/media/poster-3.jpg", alt: "Unboxing" },
] as const;

const PortafolioUgcV17 = () => {
  const pista = useRef<HTMLDivElement>(null);

  const mover = (dir: number) => {
    const el = pista.current;
    if (!el) return;
    const carta = el.querySelector<HTMLElement>("[data-carta]");
    const paso = carta ? carta.offsetWidth + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * paso, behavior: "smooth" });
  };

  return (
    <>
      <LandingNavbar isLanding />

      <main className="min-h-screen bg-[#F6F7FB] dark:bg-[#0E0E10] pt-28 md:pt-36 pb-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-[11px] font-light uppercase tracking-[0.22em] text-black/40 dark:text-white/40">
            UGC V17 · Portafolio
          </p>
          <h1 className="mt-4 text-5xl md:text-7xl font-normal tracking-tight text-black dark:text-white">
            Trabajo
          </h1>
          <p data-anim-heading className="mt-4 max-w-xl text-lg font-light text-black/70 dark:text-white/70">
            Las ocho piezas del carrusel: cuatro videos y cuatro fotos, tal como salen en la plantilla.
          </p>

          <div className="mt-8 flex items-center gap-3">
            <button
              type="button"
              onClick={() => mover(-1)}
              aria-label="Anterior"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-black ring-1 ring-black/10 transition hover:bg-black hover:text-white dark:bg-[#18181B] dark:text-white dark:ring-white/10 dark:hover:bg-white dark:hover:text-black"
            >
              <ChevronLeft size={20} strokeWidth={1.6} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => mover(1)}
              aria-label="Siguiente"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-black ring-1 ring-black/10 transition hover:bg-black hover:text-white dark:bg-[#18181B] dark:text-white dark:ring-white/10 dark:hover:bg-white dark:hover:text-black"
            >
              <ChevronRight size={20} strokeWidth={1.6} aria-hidden />
            </button>
          </div>
        </div>

        <div
          ref={pista}
          className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 md:px-[max(1.5rem,calc((100vw-72rem)/2))] [scrollbar-width:none]"
        >
          {PIEZAS.map((p, i) => (
            <figure
              key={p.src}
              data-carta
              className="w-[70vw] shrink-0 snap-start sm:w-[42vw] md:w-[250px]"
            >
              {p.tipo === "video" ? (
                <video
                  src={p.src}
                  poster={p.poster}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={`${p.alt} (${i + 1})`}
                  onMouseEnter={(e) => { void e.currentTarget.play().catch(() => {}); }}
                  onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                  onClick={(e) => {
                    const el = e.currentTarget;
                    if (el.paused) void el.play().catch(() => {});
                    else { el.pause(); el.currentTime = 0; }
                  }}
                  className="aspect-[9/16] w-full cursor-pointer rounded-[20px] bg-[#E9EEF6] object-cover"
                />
              ) : (
                <img
                  src={p.src}
                  alt={p.alt}
                  loading="lazy"
                  width={1080}
                  height={1920}
                  className="aspect-[9/16] w-full rounded-[20px] bg-[#E9EEF6] object-cover"
                />
              )}
              <figcaption className="mt-3 text-[13px] font-light text-black/50 dark:text-white/45">
                {p.tipo === "video" ? "Video" : "Foto"} · {p.alt}
              </figcaption>
            </figure>
          ))}
        </div>
      </main>

      <LandingFooter themed variant="creator" />
    </>
  );
};

export default PortafolioUgcV17;
