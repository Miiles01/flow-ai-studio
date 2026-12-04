import { useEffect, useRef } from "react";
import gsap from "gsap";

/*
  Testimonios con el efecto de mwg_effect025 (tarjetas tiradas que se enderezan al
  pasar el mouse), pero con el diseño del sitio: fondo crema, tarjetas blancas y
  texto negro. En celular es un carrusel normal que se desliza con el dedo.
*/

type Testimonio = { frase: string; nombre: string; puesto: string; iniciales: string; tono: string; oscuro?: boolean; sticker: string; giro: number };

const TESTIMONIOS: Testimonio[] = [
  {
    frase: "Entendió el brief desde la primera llamada y nos entregó justo lo que la campaña necesitaba.",
    nombre: "Mariana López",
    puesto: "Marketing · La Roche-Posay",
    iniciales: "ML",
    sticker: "corazon-rosa",
    giro: -12,
    tono: "#FFFFFF",
  },
  {
    frase: "Le mandamos el brief un lunes y el viernes teníamos tres ganchos distintos para probar.",
    nombre: "Andrés Ruiz",
    puesto: "Performance · Zara",
    iniciales: "AR",
    sticker: "chispa-azul",
    giro: 8,
    tono: "#0D0D0D",
    oscuro: true,
  },
  {
    frase: "Entiende el producto y el tono de la marca sin que se lo expliquemos dos veces.",
    nombre: "Sofía Herrera",
    puesto: "Brand Manager · Samsung",
    iniciales: "SH",
    sticker: "corazon-lima",
    giro: 14,
    tono: "#F4EFE6",
  },
];

const Testimonios = () => {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cont = contenedor.current;
    if (!cont) return;
    const cards = Array.from(cont.querySelectorAll<HTMLElement>(".t-card"));
    const contents = Array.from(cont.querySelectorAll<HTMLElement>(".t-content"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      if (reduce) return;
      const rotationAmount = 26;
      const alAzar = () => Math.random() - 0.5;
      let actual = 0;

      cards.forEach((card) =>
        gsap.set(card, {
          xPercent: alAzar() * 8,
          yPercent: alAzar() * 8,
          rotation: alAzar() * rotationAmount,
        }),
      );

      const reset = (i: number) =>
        gsap.to(cards[i], {
          xPercent: alAzar() * 8,
          yPercent: alAzar() * 8,
          rotation: alAzar() * rotationAmount,
          scale: 1,
          duration: 0.8,
          ease: "elastic.out(1, 0.75)",
        });

      const activar = (i: number) => {
        gsap.to(cards[i], {
          xPercent: 0,
          yPercent: 0,
          rotation: 0,
          scale: 1.06,
          duration: 0.8,
          ease: "elastic.out(1, 0.75)",
        });
        contents.forEach((content, index) => {
          gsap.to(content, {
            xPercent: index === i ? 0 : 12 / (index - i),
            duration: 0.8,
            ease: "elastic.out(1, 0.75)",
          });
        });
      };

      const mover = (e: MouseEvent) => {
        const caja = cont.getBoundingClientRect();
        const porcentaje = (e.clientX - caja.left) / cont.clientWidth;
        const indice = Math.ceil(porcentaje * cards.length);
        if (indice !== actual && indice > 0 && indice <= cards.length) {
          if (actual !== 0) reset(actual - 1);
          actual = indice;
          activar(actual - 1);
        }
      };

      const salir = () => {
        if (actual !== 0) reset(actual - 1);
        actual = 0;
        gsap.to(contents, { xPercent: 0, duration: 0.8, ease: "elastic.out(1, 0.75)" });
      };

      cont.addEventListener("mousemove", mover);
      cont.addEventListener("mouseleave", salir);
      return () => {
        cont.removeEventListener("mousemove", mover);
        cont.removeEventListener("mouseleave", salir);
        gsap.killTweensOf(cards);
        gsap.killTweensOf(contents);
        gsap.set(cards, { clearProps: "transform" });
        gsap.set(contents, { clearProps: "transform" });
      };
    });

    // En celular no hay tarjetas tiradas: todo recto y deslizable
    const limpiarMovil = () => {
      if (window.innerWidth < 768) {
        gsap.killTweensOf(cards);
        gsap.killTweensOf(contents);
        gsap.set(cards, { clearProps: "transform" });
        gsap.set(contents, { clearProps: "transform" });
      }
    };
    limpiarMovil();
    window.addEventListener("resize", limpiarMovil);

    return () => {
      window.removeEventListener("resize", limpiarMovil);
      mm.revert();
    };
  }, []);

  return (
    <section
      aria-labelledby="testimonios-title"
      className="mwg-testimonios relative z-10 w-full overflow-x-clip bg-transparent py-20 text-black dark:text-white md:py-32"
    >
      <style>{`
        .mwg-testimonios .t-card{aspect-ratio:0.9;flex:0 0 auto;width:78vw}
        /* Compu: tarjetas más grandes y centradas, con aire arriba y abajo para que
           al girar y crecer (scale 1.06) nunca se corten */
        @media (min-width:768px){
          .mwg-testimonios .t-row{justify-content:center;padding:4vw 0}
          .mwg-testimonios .t-card{width:clamp(250px,25vw,360px)}
          .mwg-testimonios .t-card:not(:first-child){margin-left:3vw}
          .mwg-testimonios .t-quote{font-size:clamp(20px,1.75vw,28px);line-height:1.15}
        }
        /* En celular nada de tarjetas torcidas: manda el carrusel */
        @media (max-width:767.98px){
          /* El último hueco a la derecha (si no, el padding derecho se pierde al deslizar) */
          .mwg-testimonios .t-row::after{content:"";flex:0 0 8px}
          .mwg-testimonios .t-card{width:82vw}
          .mwg-testimonios .t-card,
          .mwg-testimonios .t-content{transform:none!important}
        }
        @media (prefers-reduced-motion:reduce){
          .mwg-testimonios .t-card{transform:none!important}
        }
      `}</style>

      <h2
        id="testimonios-title"
        className="mx-6 mb-10 text-center text-4xl font-normal leading-[1] tracking-[-0.03em] text-black [text-wrap:balance] dark:text-white md:mx-auto md:mb-6 md:text-6xl lg:text-7xl"
      >
        Testimonios
      </h2>

      <div
        ref={contenedor}
        className="t-row flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pt-6 pb-2 [scrollbar-width:none] md:snap-none md:gap-0 md:overflow-visible md:px-0 md:pb-0"
      >
        {TESTIMONIOS.map((t, i) => (
          <article
            key={t.nombre}
            className="t-card relative shrink-0 snap-start md:shrink"
            style={{ zIndex: (i * 3) % 7 + 1 }}
          >
            <img src={`/laura/stickers/${t.sticker}.svg`} alt="" aria-hidden="true" draggable={false}
              className="pointer-events-none absolute -right-3 -top-5 z-10 w-14 md:-right-4 md:-top-6 md:w-[4.2vw] md:max-w-[64px]"
              style={{ transform: `rotate(${t.giro}deg)` }} />
            <div
              className={`t-content flex h-full flex-col justify-between rounded-[24px] p-6 md:p-8 ${t.oscuro ? "text-white" : "text-black ring-1 ring-black/[0.06] dark:text-white dark:ring-white/10"}`}
              style={{ backgroundColor: t.tono }}
            >
              <p className="t-quote max-w-[24ch] text-[19px] font-normal leading-[1.15] tracking-[-0.02em] sm:text-[22px]">
                “{t.frase}”
              </p>
              <div className={`mt-6 flex items-center gap-4 border-t border-dashed pt-6 ${t.oscuro ? "border-white/20" : "border-black/15 dark:border-white/15"}`}>
                <div className={`t-bubble grid aspect-square w-11 shrink-0 place-items-center rounded-full ${t.oscuro ? "bg-white/10" : "bg-[#F1ECE3] dark:bg-white/10"}`}>
                  <span className={`text-[11px] font-medium tracking-tight ${t.oscuro ? "text-white/85" : "text-black/70 dark:text-white/80"}`}>
                    {t.iniciales}
                  </span>
                </div>
                <div>
                  <p className="t-name text-[15px] font-normal leading-none tracking-tight">{t.nombre}</p>
                  <p className={`t-job mt-1.5 text-xs leading-none ${t.oscuro ? "text-white/60" : "text-black/50 dark:text-white/50"}`}>
                    {t.puesto}
                  </p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Testimonios;
