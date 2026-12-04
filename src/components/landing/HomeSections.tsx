import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

type Plan = { name: string; price: string; unit: string; from?: string; note?: string; intro: string; features: string[] };
type Faq = { q: string; a: string[] };

// Piezas de Laura para «Trabajos» (de ugc-v24/media): 4 videos y 4 fotos, cada una con su marca
type Pieza = { tipo: "video" | "foto"; src: string; poster?: string; etiqueta: string; marca: string };
const PIEZAS: Pieza[] = [
  { tipo: "video", src: "/laura/video-1.mp4", poster: "/laura/poster-1.jpg", etiqueta: "Unboxing", marca: "La Roche-Posay" },
  { tipo: "foto", src: "/laura/foto-4.jpg", etiqueta: "Try-on", marca: "Zara" },
  { tipo: "video", src: "/laura/video-2.mp4", poster: "/laura/poster-2.jpg", etiqueta: "Reseña", marca: "Vichy" },
  { tipo: "foto", src: "/laura/foto-1.jpg", etiqueta: "Tech", marca: "Samsung" },
  { tipo: "video", src: "/laura/video-3.mp4", poster: "/laura/poster-3.jpg", etiqueta: "Anuncio", marca: "L’Oréal" },
  { tipo: "foto", src: "/laura/foto-2.jpg", etiqueta: "Fitness", marca: "Adidas" },
  { tipo: "video", src: "/laura/video-4.mp4", poster: "/laura/poster-4.jpg", etiqueta: "Rutina", marca: "Chanel" },
  { tipo: "foto", src: "/laura/foto-3.jpg", etiqueta: "Lifestyle", marca: "Pull&Bear" },
];

// Pauta de colaboración de Laura: precios de ejemplo, se ajustan por proyecto.
const PAUTA: Plan[] = [
  {
    name: "Reel o TikTok",
    price: "$3,500",
    unit: "MXN por video",
    intro: "Una pieza vertical de 15 a 30 segundos.",
    features: ["Guion y concepto", "Grabación (1 locación)", "Edición, audio y subtítulos", "1 ronda de cambios"],
  },
  {
    name: "Campaña",
    from: "desde",
    price: "$8,000",
    unit: "MXN",
    note: "*3 a 5 piezas, verticales u horizontales",
    intro: "Para lanzar un producto con varias piezas.",
    features: ["Guion y dirección", "Grabación (2 locaciones)", "3 a 5 cortes finales", "Entrega en 2 semanas"],
  },
];

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.3 2.3 4.7-5" />
  </svg>
);

/** Secciones del home debajo del hero: qué puedes crear, planes y preguntas frecuentes.
 *  `beforeFaq` se muestra entre los planes y las preguntas. */
const HomeSections = ({ beforeFaq }: { beforeFaq?: ReactNode }) => {
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState(0);
  const faqGridRef = useRef<HTMLDivElement>(null);
  const faqTitleRef = useRef<HTMLHeadingElement>(null);

  // Título de las preguntas fijo mientras se recorren (tablet y escritorio). Con
  // ScrollSmoother, position: sticky no funciona: se fija con un pin de ScrollTrigger.
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const grid = faqGridRef.current;
      const title = faqTitleRef.current;
      if (!grid || !title) return;
      const st = ScrollTrigger.create({
        trigger: grid,
        start: "top 120px",
        end: () => `bottom ${120 + title.offsetHeight}px`,
        pin: title,
        // El home usa ScrollSmoother, que se crea después de este efecto
        pinType: "transform",
        pinSpacing: false,
        invalidateOnRefresh: true,
      });
      return () => st.kill();
    });
    return () => mm.revert();
  }, []);

  // Abrir o cerrar una pregunta cambia el alto de la lista: recalcula el pin al terminar.
  useEffect(() => {
    const id = setTimeout(() => ScrollTrigger.refresh(), 550);
    return () => clearTimeout(id);
  }, [openFaq]);

  // Preguntas que le hacen a la creadora (marcas y equipos antes de colaborar).
  const faqs: Faq[] = [
    {
      q: "¿Con qué marcas has trabajado?",
      a: [
        "Con marcas de belleza, moda, tecnología y lifestyle: Adidas, Samsung, Zara, La Roche-Posay, L’Oréal, Shein, Versace, Vogue y Spotify, entre otras.",
        "Para cada una hice video vertical: unboxing, rutina, reseña honesta o pieza de campaña.",
      ],
    },
    {
      q: "¿Qué incluye una colaboración?",
      a: [
        "Idea y guion, grabación, edición, audio y subtítulos, además de una ronda de cambios incluida.",
        "Si necesitan varios cortes para probar en pauta, se cotiza como paquete de campaña.",
      ],
    },
    {
      q: "¿Cuánto tarda un video?",
      a: [
        "Un video vertical tarda de 5 a 7 días hábiles desde que tengo el producto y el brief aprobados. Una campaña de 3 a 5 piezas, dos semanas.",
        "Si es urgente, se puede revisar entrega express según la agenda de esa semana.",
      ],
    },
    {
      q: "¿Cómo empieza el proyecto?",
      a: [
        "Me mandan el producto y un brief corto por correo (qué es, a quién le habla y qué quieren lograr), y acordamos una llamada de 20 minutos.",
        "De ahí salen el guion y las fechas; nada se graba sin brief aprobado.",
      ],
    },
    {
      q: "¿Puedes grabar en locación o viajar?",
      a: [
        "Sí. Grabo en interiores y exteriores en CDMX y Estado de México sin costo extra; fuera de ahí se suman viáticos.",
        "Si la marca tiene locación propia, mejor: se agenda la visita y se graba ahí.",
      ],
    },
    {
      q: "¿Qué pasa con los derechos y la exclusividad?",
      a: [
        "El video se entrega para uso orgánico de la marca durante 30 días; la pauta pagada y la cesión de derechos se acuerdan aparte, por escrito.",
        "La exclusividad por categoría también se puede, con un plazo y un costo claros desde el inicio.",
      ],
    },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a.join(" ") },
    })),
  };

  // Carrusel de Trabajos. Compu y tablet: la pista empieza alineada con el título y llega
  // hasta el borde derecho de la pantalla; la tarjeta que asoma a la derecha se desvanece
  // y, al avanzar, las que salen se desvanecen por la izquierda. Se mueve con transform.
  // Celular: se desliza con el dedo (scroll con imán), con el mismo margen del título.
  const trabajosRef = useRef<HTMLDivElement>(null);
  const pistaRef = useRef<HTMLDivElement>(null);
  const [trabajo, setTrabajo] = useState(0);
  const [esMovil, setEsMovil] = useState(false);
  const [paso, setPaso] = useState(0);
  const [maxTrabajo, setMaxTrabajo] = useState(0);
  const moverTrabajos = (dir: number) => setTrabajo((i) => (i + dir > maxTrabajo ? 0 : i + dir < 0 ? maxTrabajo : i + dir));

  useEffect(() => {
    const medir = () => {
      const movil = window.innerWidth < 768;
      setEsMovil(movil);
      const pista = pistaRef.current, vista = trabajosRef.current;
      const carta = pista?.querySelector<HTMLElement>("figure");
      if (!pista || !vista || !carta) return;
      const gap = parseFloat(getComputedStyle(pista).columnGap) || 20;
      const p = carta.offsetWidth + gap;
      const inicio = parseFloat(getComputedStyle(pista).paddingLeft) || 0;
      setPaso(p);
      // Avanza hasta que la última tarjeta entra completa antes del desvanecido derecho
      setMaxTrabajo(Math.max(0, Math.ceil(PIEZAS.length - (vista.clientWidth * 0.9 - inicio) / p)));
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);
  useEffect(() => { setTrabajo((i) => Math.min(i, maxTrabajo)); }, [maxTrabajo]);

  // Avanza solo cada 4.5 s en compu y tablet (vuelve al inicio al llegar al final)
  useEffect(() => {
    if (esMovil || maxTrabajo === 0) return;
    const id = window.setInterval(() => setTrabajo((i) => (i + 1 > maxTrabajo ? 0 : i + 1)), 4500);
    return () => window.clearInterval(id);
  }, [maxTrabajo, esMovil]);

  useEffect(() => {
    trabajosRef.current?.querySelectorAll("video").forEach((v) => { v.muted = true; void v.play().catch(() => {}); });
  }, []);

  // Pauta sube ENCIMA de Trabajos (como las secciones de ugc-v25): cuando Trabajos llega
  // abajo, baja al 40 % del ritmo del scroll y se oscurece un poco. Solo en compu.
  const trabajosSecRef = useRef<HTMLElement>(null);
  const pautaSecRef = useRef<HTMLElement>(null);
  const veloRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const sec = trabajosSecRef.current, velo = veloRef.current;
      if (!sec || !velo) return;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: "bottom bottom", end: () => `+=${window.innerHeight}`, scrub: true, invalidateOnRefresh: true },
        defaults: { ease: "none" },
      });
      tl.to(sec, { y: () => window.innerHeight * 0.6 }, 0).to(velo, { opacity: 0.18 }, 0);
      return () => { tl.scrollTrigger?.kill(); tl.kill(); gsap.set([sec, velo], { clearProps: "all" }); };
    });
    return () => mm.revert();
  }, []);

  return (
    <>
      {/* TRABAJOS: carrusel de los videos de la creadora */}
      <section ref={trabajosSecRef} aria-labelledby="work-title" className="trabajos relative z-[1] bg-white py-24 dark:bg-[#0E0E10] md:py-32">
        <style>{`
          /* Margen izquierdo = el mismo del título (contenedor de 72rem + su padding) */
          .trabajos{--gutter:calc(max(0px,(100vw - 72rem) / 2) + 24px)}
          @media (min-width:768px){.trabajos{--gutter:calc(max(0px,(100vw - 72rem) / 2) + 40px)}}
          .trabajos .t-pista{padding-left:var(--gutter);padding-right:var(--gutter)}
          .trabajos .t-vista{scroll-padding-left:var(--gutter)}
          .trabajos .t-carta{width:72vw}
          @media (min-width:768px){.trabajos .t-carta{width:min(30vw,300px)}}
          @media (min-width:1280px){.trabajos .t-carta{width:min(21vw,300px)}}
        `}</style>
        {/* Velo que oscurece Trabajos mientras la Pauta sube encima */}
        <div ref={veloRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 bg-black opacity-0" />
        <div className="mx-auto max-w-6xl px-6 md:px-10">
          <div className="flex items-end justify-between gap-6">
            <div>
              <h2 id="work-title" className="text-5xl md:text-7xl font-normal tracking-tight leading-[1.05] text-black dark:text-white">
                Trabajos
              </h2>
              <p data-anim-heading className="mt-5 text-lg md:text-xl font-light text-black/70 dark:text-white/70 max-w-2xl">
                Videos que hice para marcas: de la idea y el guion al corte final.
              </p>
            </div>
            <div className="hidden shrink-0 items-center gap-2 pb-2 md:flex">
              <button
                type="button"
                onClick={() => moverTrabajos(-1)}
                aria-label="Trabajo anterior"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-black ring-1 ring-black/10 transition hover:bg-black hover:text-white dark:bg-[#18181B] dark:text-white dark:ring-white/10 dark:hover:bg-white dark:hover:text-black"
              >
                <ChevronLeft size={20} strokeWidth={1.6} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => moverTrabajos(1)}
                aria-label="Siguiente trabajo"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-black ring-1 ring-black/10 transition hover:bg-black hover:text-white dark:bg-[#18181B] dark:text-white dark:ring-white/10 dark:hover:bg-white dark:hover:text-black"
              >
                <ChevronRight size={20} strokeWidth={1.6} aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <div className="relative mt-12 md:mt-14">
          <div
            ref={trabajosRef}
            className={`t-vista ${esMovil ? "snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]" : "overflow-hidden"}`}
          >
            <div
              ref={pistaRef}
              className="t-pista flex w-max gap-4 transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] md:gap-5"
              style={{ transform: !esMovil ? `translateX(${-trabajo * paso}px)` : undefined }}
            >
              {PIEZAS.map((p) => (
                <figure key={p.src} className="t-carta m-0 shrink-0 snap-start">
                  <div className="overflow-hidden rounded-[20px] bg-[#F3F6FC]">
                    {p.tipo === "video" ? (
                      <video
                        src={p.src}
                        poster={p.poster}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        aria-label={`Video de Laura: ${p.etiqueta.toLowerCase()} para ${p.marca}`}
                        className="aspect-[9/16] w-full object-cover"
                      />
                    ) : (
                      <img src={p.src} alt={`Foto de Laura: ${p.etiqueta.toLowerCase()} para ${p.marca}`} loading="lazy" className="aspect-[9/16] w-full object-cover" />
                    )}
                  </div>
                  <figcaption className="mt-3 text-sm font-normal text-black dark:text-white">{p.marca}</figcaption>
                </figure>
              ))}
            </div>
          </div>
          {/* Desvanecidos ligeros de los bordes (tablet y compu): a la derecha mientras quedan
              tarjetas por ver; a la izquierda solo al llegar al final del carrusel */}
          <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-[10vw] bg-gradient-to-l from-white/80 to-transparent transition-opacity duration-700 dark:from-[#0E0E10]/80 md:block ${trabajo < maxTrabajo ? "opacity-100" : "opacity-0"}`} />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 z-20 hidden bg-gradient-to-r from-white/80 to-transparent transition-opacity duration-700 dark:from-[#0E0E10]/80 md:block ${maxTrabajo > 0 && trabajo === maxTrabajo ? "opacity-100" : "opacity-0"}`}
            style={{ width: "calc(var(--gutter) + 3vw)" }}
          />
        </div>
      </section>

      {/* ELIGE TU PLAN */}
      <section ref={pautaSecRef} aria-labelledby="plans-title" className="relative z-[2] bg-white px-6 py-24 dark:bg-[#0E0E10] md:py-32">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.35fr] gap-12 lg:gap-16 items-start">
          <div>
            <h2 id="plans-title" className="text-6xl md:text-8xl font-normal tracking-tight leading-[0.95] text-black dark:text-white">
              Pauta
            </h2>
            <p data-anim-heading className="mt-8 text-xl md:text-2xl font-light text-black/75 dark:text-white/70 leading-snug max-w-sm">
              Precios de ejemplo para nuestras colaboraciones; cada proyecto se cotiza según alcance.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            {PAUTA.map((plan, i) => {
              const featured = i === 1;
              return (
                <article
                  key={plan.name}
                  data-anim-heading
                  className={`rounded-[24px] p-8 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 ${
                    featured ? "bg-black text-white dark:bg-white dark:text-black" : "bg-[linear-gradient(180deg,#FEFDFB_0%,#FEF5F0_100%)] text-black dark:bg-none dark:bg-[#18181B] dark:text-white"
                  }`}
                >
                  <div className="flex flex-col">
                    <h3 className="text-2xl md:text-3xl font-normal tracking-tight">{plan.name}</h3>
                    {/* Precio en su propia línea (no choca con la unidad ni con la otra columna) */}
                    <p className="mt-4 whitespace-nowrap">
                      {plan.from && (
                        <span className={`mr-2 text-sm font-light ${featured ? "text-white/80 dark:text-black/60" : "text-black/60 dark:text-white/60"}`}>
                          {plan.from}
                        </span>
                      )}
                      <span className="text-[44px] md:text-5xl lg:text-[54px] font-normal tracking-[-0.04em] leading-none">{plan.price}</span>
                    </p>
                    <p className={`mt-2 text-sm font-light ${featured ? "text-white/80 dark:text-black/60" : "text-black/60 dark:text-white/60"}`}>{plan.unit}</p>
                    {plan.note && (
                      <p className={`mt-3 text-sm font-light ${featured ? "text-white/80 dark:text-black/60" : "text-black/60 dark:text-white/60"}`}>{plan.note}</p>
                    )}
                  </div>
                  <div>
                    <p className={`text-[15px] font-light ${featured ? "text-white/90 dark:text-black/70" : "text-black/70 dark:text-white/70"}`}>{plan.intro}</p>
                    <ul className="mt-5 flex flex-col gap-3">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-3 text-[15px] font-light">
                          <CheckIcon />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {beforeFaq}

      {/* PREGUNTAS FRECUENTES */}
      <section aria-labelledby="faq-title" className="px-6 pt-24 pb-16 md:pt-32 md:pb-20">
        <div ref={faqGridRef} className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[1fr_1.35fr] gap-12 lg:gap-16 items-start">
          <h2 ref={faqTitleRef} id="faq-title" className="text-5xl lg:text-7xl font-normal tracking-tight leading-[1.02] text-black dark:text-white">
            {t("home.landing.faq_title")}
          </h2>

          <div>
            {faqs.map((faq, i) => {
              const open = openFaq === i;
              const panelId = `faq-panel-${i}`;
              return (
                <div key={faq.q}>
                  <h3 className="no-split">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : i)}
                      aria-expanded={open}
                      aria-controls={panelId}
                      className="w-full flex items-center justify-between gap-6 py-7 text-left text-2xl md:text-[28px] font-normal tracking-tight text-black dark:text-white"
                    >
                      {faq.q}
                      <ChevronDown
                        size={22}
                        strokeWidth={1.5}
                        aria-hidden
                        className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180 text-black dark:text-white" : "text-miiles-gray-400"}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    className={`grid transition-[grid-template-rows] duration-500 ease-nav-morph ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div className="pb-8 pr-12 flex flex-col gap-5">
                        {faq.a.map((p) => (
                          <p key={p} className="text-base md:text-[17px] font-light leading-relaxed text-black/80 dark:text-white/75">
                            {p}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      </section>
    </>
  );
};

export default HomeSections;
