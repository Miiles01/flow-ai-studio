import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslation } from "react-i18next";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { InertiaPlugin } from "gsap/InertiaPlugin";

import LandingNavbar from "@/components/LandingNavbar";
import LandingFooter from "@/components/LandingFooter";
import LogosRotativos from "@/components/LogosRotativos";
import CrearScrollSection from "@/components/landing/CrearScrollSection";
// HeroPrompt (el campo de la portada) se conserva en src/components/landing/HeroPrompt.tsx — oculto por decisión del usuario.
import HomeSections from "@/components/landing/HomeSections";
import Testimonios from "@/components/landing/Testimonios";
import { usePageSeo } from "@/hooks/usePageSeo";
import { useHeadTags } from "@/hooks/useHeadTags";
import { langOf, LOCALE_OF } from "@/i18n";
import { useTheme } from "@/contexts/ThemeContext";
// Graphic assets copied from Downloads

// Marcas que confiaron en ella en otros portafolios (logos de ugc-v24/media/marcas)
const MARCAS = [
  "/laura/marcas/adidas-13.svg",
  "/laura/marcas/bershka-1.svg",
  "/laura/marcas/chanel.svg",
  "/laura/marcas/dji-1.svg",
  "/laura/marcas/la-roche-posay.svg",
  "/laura/marcas/loreal.svg",
  "/laura/marcas/pull-bear-2.svg",
  "/laura/marcas/samsung-8.svg",
  "/laura/marcas/shein.svg",
  "/laura/marcas/spotify-logo.svg",
  "/laura/marcas/versace.svg",
  "/laura/marcas/vichy.svg",
  "/laura/marcas/vogue.svg",
  "/laura/marcas/zara.svg",
  "/laura/marcas/zoah-1.svg",
];

// Tarjetas de ideas UGC (mismo estilo que la animación de arriba)
// «Sobre mí» de Laura (plantilla: textos de ejemplo que la creadora reemplaza)
// Frase de «Sobre mí»: palabras, stickers dentro del texto y un tramo resaltado con marcatextos
type Pieza = { p: string } | { icono: string } | { marca: string };
const SOBRE_MI: Pieza[] = [
  { p: "Soy Laura," }, { icono: "flor-lima" }, { p: "creadora UGC en la Ciudad de México." },
  { marca: "Convierto productos en videos" }, { icono: "ovalos-azul" },
  { p: "que se sienten como la recomendación de una amiga:" }, { icono: "corazon-rosa" },
  { p: "honestos, cercanos y hechos para vender." }, { icono: "chispa-azul" },
];
const DATOS_SOBRE_MI = [
  { t: "Desde", v: "Ciudad de México" },
  { t: "Experiencia", v: "4 años creando video para marcas" },
  { t: "Reconocimientos", v: "Creadora destacada en campañas de L’Oréal y Samsung" },
  { t: "Idiomas", v: "Español e inglés" },
];

const swirlImages = [
  "/ugc-cards/comentario.webp",
  "/ugc-cards/tareas.webp",
  "/ugc-cards/kit.webp",
  "/ugc-cards/archivo.webp",
  "/ugc-cards/metricas.webp",
  "/ugc-cards/entrega.webp",
  "/ugc-cards/voz.webp",
  "/ugc-cards/instagram.webp",
];


gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, CustomEase, InertiaPlugin);
if (!CustomEase.get("osmo-ease")) {
  CustomEase.create("osmo-ease", "0.625, 0.05, 0, 1");
}

const renderWord = (word: string, isItalic = false) => {
  return (
    <span className="word">
      {word.split("").map((char, idx) => (
        <span key={idx} className="letter">
          <span
            style={
              isItalic
                ? { fontFamily: "'Welth Catritz', serif", fontStyle: "italic", textTransform: "none" }
                : undefined
            }
          >
            {char}
          </span>
        </span>
      ))}
    </span>
  );
};

const Landing = () => {
  const { t, i18n } = useTranslation();
  const { isDark } = useTheme();
  const lang = langOf(i18n.language);
  // Plantilla de Laura (ugc-v26): SEO propio, no el de miiles.app
  usePageSeo({
    title: "Laura · Creadora de contenido UGC | Portafolio",
    description: "Laura, creadora de contenido UGC en la Ciudad de México: videos y fotos para marcas de belleza, moda, tecnología y lifestyle.",
    robots: "index, follow",
  });
  useHeadTags({
    canonical: "https://wearemiiles.com/ugc-v26/",
    meta: [
      { attr: "property", key: "og:url", content: "https://wearemiiles.com/ugc-v26/" },
      { attr: "property", key: "og:locale", content: LOCALE_OF[lang].replace("-", "_") },
    ],
  }, [lang]);
  const smootherRef = useRef<ScrollSmoother | null>(null);
  const orbitSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    smootherRef.current = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 1.4,
      effects: true,
    });

    // Animaciones para descripciones (no headings)
    const animated: HTMLElement[] = [];
    const animate = (selector: string, y: number, duration: number) => {
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        animated.push(el);
        gsap.fromTo(el, { opacity: 0, y }, {
          opacity: 1, y: 0, duration, ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
      });
    };

    // (Sin fade por sección: las secciones que suben encima de otra deben verse sólidas)

    animate("[data-anim-heading]", 40, 0.8);
    animate("[data-split]", 15, 0.5);

    // Removed main heading animation as per user request

    // SplitText line reveal en h1/h2/h3
    const splits: SplitText[] = [];
    const runSplit = () => {
      document.querySelectorAll<HTMLElement>("#smooth-content h1:not(.no-split), #smooth-content h2:not(.no-split), #smooth-content h3:not(.no-split)").forEach((el) => {
        const split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "line" });
        splits.push(split);
        gsap.fromTo(
          split.lines,
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 0.9,
            stagger: 0.08,
            ease: "osmo-ease",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          }
        );
      });
    };
    const fontsReady = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
    if (fontsReady) fontsReady.then(runSplit);
    else runSplit();

    return () => {
      smootherRef.current?.kill();
      splits.forEach((s) => s.revert());
      gsap.set(animated, { clearProps: "all" });
      // GSAP automatically cleans up matchMedia added globally, but usually you return a revert.
      // We will let context/matchMedia handle it or the page unmount handle it since it's a small component.
    };
  }, []);

  // Removed Hero Title Entrance Animation (mwg_effect046 style) since we are using a simple fade now

  // Removed Drifting Notes Hero Animation logic

  // Swirling Images Animation (mwg_effect016 exact)
  useEffect(() => {
    const root = orbitSectionRef.current;
    if (!root) return;

    let mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const pinHeight = root.querySelector('.pin-height') as HTMLElement;
      const container = root.querySelector('.container') as HTMLElement;
      
      ScrollTrigger.create({
          trigger: pinHeight, // Listens to pin-height
          start: 'top top',
          end: 'bottom bottom',
          pin: container // The pinned section
      });

      const mediaWrappers = root.querySelectorAll('.media-wrapper');
      const mediasLength = mediaWrappers.length;
      const angle = 360 / mediasLength;
      const medias = root.querySelectorAll('.media');
      
      mediaWrappers.forEach((wrapper, index) => {
          // Assign the angle to each wrapper
          gsap.set(wrapper, {rotation: -angle * index});
          // Assign the opposite angle to the child of the wrapper
          gsap.set(medias[index], {rotation: angle * index});
      });
      
      const tl = gsap.timeline({
          scrollTrigger: {
              trigger: pinHeight, // Listens to pin-height
              start: 'top top',
              end: 'bottom bottom',
              scrub: true // Progresses with the scroll
          }
      });
      
      tl.to(mediaWrappers, {
          rotation: '+=180', // += adds 180 from the current angle
          stagger: 0.04, // Animation delay between each element 
          ease: 'power1.out', // Non-linear
      });
      tl.to(medias, { 
          x: 0, // Re-centers the child
          rotation: '-=180', // -= subtracts 180 from the current angle
          ease: 'power1.out', 
          stagger: 0.04, // Animation delay between each element
      }, '<'); // Means the animation starts at the start of the previous tween
      
      tl.from(medias, { 
          autoAlpha: 0, // The element is initially invisible and hidden
          duration: 0.03, // Plays quickly
          stagger: 0.04, // Animation delay between each element
      }, '<'); // Means the animation starts at the start of the previous tween
    });

    return () => {
      mm.revert();
    };
  }, []);

  // «Portafolio» llena exactamente el ancho de la pantalla (se mide la tinta real)
  const palabraRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = palabraRef.current;
    if (!el) return;
    const ajustar = () => {
      el.style.fontSize = "100px";
      const r = document.createRange();
      r.selectNodeContents(el);
      const ancho = r.getBoundingClientRect().width;
      const disponible = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) * 2;
      // 98 %: un respiro mínimo para que la última letra nunca toque el borde.
      // En compu y tablet además no pasa del alto de su mitad de pantalla.
      if (ancho > 0) {
        let fs = (98 * disponible) / ancho;
        const mitad = el.parentElement?.clientHeight ?? 0;
        if (window.innerWidth >= 768 && mitad) fs = Math.min(fs, mitad * 1.05);
        el.style.fontSize = `${fs}px`;
      }
    };
    ajustar();
    document.fonts?.ready.then(() => { ajustar(); ScrollTrigger.refresh(); });
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, []);

  // Entrada de «Portafolio»: las letras suben desde abajo, una tras otra
  useEffect(() => {
    const el = palabraRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tw = gsap.from(el.querySelectorAll(".pf-letra"), { yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.045, delay: 0.25 });
    return () => { tw.kill(); };
  }, []);

  // Marcatextos de «Sobre mí»: se pinta mientras la frase se lee con el scroll
  useEffect(() => {
    const marca = sobreMiRef.current?.querySelector<HTMLElement>(".sm-marca");
    if (!marca) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { marca.style.setProperty("--m", "1"); return; }
    const tw = gsap.fromTo(marca, { "--m": 0 }, {
      "--m": 1, ease: "none",
      scrollTrigger: { trigger: marca, start: "top 78%", end: "top 45%", scrub: true },
    });
    return () => { tw.scrollTrigger?.kill(); tw.kill(); };
  }, []);

  // Portada: al mover el cursor por la mitad de «Portafolio» van saliendo stickers que
  // aparecen con rebote, caen al fondo y salen (como «Lluvia de likes» / Made With GSAP)
  const lluviaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const zona = lluviaRef.current?.closest<HTMLElement>(".portada");
    if (!zona) return;
    const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fino || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const STICKERS = ["flor-lima", "chispa-rosa", "corazon-lima", "ovalos-azul", "flor-azul", "chispa-azul", "corazon-rosa", "ovalos-rosa"];
    let n = 0, ultX = 0, ultY = 0, vivos = 0;
    const soltar = (x: number, y: number, dx: number) => {
      if (vivos > 24) return;
      const img = document.createElement("img");
      img.src = `/laura/stickers/${STICKERS[n++ % STICKERS.length]}.svg`;
      img.alt = ""; img.className = "sticker-cae"; img.draggable = false;
      zona.appendChild(img); vivos++;
      const alto = zona.clientHeight, tam = 96;
      gsap.set(img, { x: x - tam / 2, y: y - tam / 2, rotation: gsap.utils.random(-12, 12), scale: 1.3 });
      gsap.timeline({ onComplete: () => { img.remove(); vivos--; } })
        .to(img, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" }, 0)
        .to(img, { y: alto - tam * 0.95, duration: 0.55, ease: "back.in(1.1)" }, 0)
        .to(img, { x: `+=${dx * 2}`, duration: 0.55, ease: "power1.in" }, 0)
        .to(img, { y: alto + tam * 0.6, x: `+=${dx * 1.6}`, rotation: gsap.utils.random(-30, 30), scale: 0.9, duration: 0.4, ease: "back.in(1.6)" });
    };
    const mover = (e: PointerEvent) => {
      const r = zona.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const dist = Math.hypot(x - ultX, y - ultY);
      if (dist < 90) return; // uno cada ~90 px de movimiento
      soltar(x, y, (x - ultX) * 0.35);
      ultX = x; ultY = y;
    };
    zona.addEventListener("pointermove", mover);
    return () => { zona.removeEventListener("pointermove", mover); zona.querySelectorAll(".sticker-cae").forEach((n) => n.remove()); };
  }, []);

  // «Sobre mí» sube ENCIMA de la portada (como Pauta sobre Trabajos y las secciones de la V25):
  // la portada baja al 40 % del ritmo del scroll y se oscurece un poco. Solo en compu.
  const portadaRef = useRef<HTMLElement>(null);
  const veloPortadaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const sec = portadaRef.current, velo = veloPortadaRef.current;
      if (!sec || !velo) return;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: "bottom bottom", end: () => `+=${window.innerHeight}`, scrub: true, invalidateOnRefresh: true },
        defaults: { ease: "none" },
      });
      tl.to(sec, { y: () => window.innerHeight * 0.6 }, 0).to(velo, { opacity: 0.18 }, 0);
      return () => { tl.scrollTrigger?.kill(); tl.kill(); gsap.set([sec, velo], { clearProps: "transform,opacity" }); };
    });
    return () => mm.revert();
  }, []);

  // «Sobre mí»: cada palabra pasa de tenue a negra con el scroll
  const sobreMiRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = sobreMiRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const palabras = el.querySelectorAll(".sm-palabra");
    const tw = gsap.fromTo(palabras, { opacity: 0.14 }, {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true },
    });
    return () => { tw.scrollTrigger?.kill(); tw.kill(); };
  }, []);

  // Footer revelado solo en compu (en celular va normal, al final de la página)
  const [esCompu, setEsCompu] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);
  const [altoFooter, setAltoFooter] = useState(0);
  const huecoRef = useRef<HTMLDivElement>(null);
  const footerFijoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const cambio = () => setEsCompu(mq.matches);
    mq.addEventListener("change", cambio);
    return () => mq.removeEventListener("change", cambio);
  }, []);
  useEffect(() => {
    const pie = footerFijoRef.current;
    if (!esCompu || !pie) return;
    const medir = () => { setAltoFooter(pie.offsetHeight); ScrollTrigger.refresh(); };
    const ro = new ResizeObserver(medir);
    ro.observe(pie);
    medir();
    return () => ro.disconnect();
  }, [esCompu]);
  useEffect(() => {
    const hueco = huecoRef.current, pie = footerFijoRef.current;
    if (!esCompu || !hueco || !pie || !altoFooter) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // El footer sube un poco mientras se descubre (parallax, como en la V25)
    const tw = gsap.fromTo(pie.querySelector(".footer-creador-in"), { yPercent: -30 }, {
      yPercent: 0, ease: "none",
      scrollTrigger: { trigger: hueco, start: "top bottom", end: "bottom bottom", scrub: true },
    });
    return () => { tw.scrollTrigger?.kill(); tw.kill(); };
  }, [esCompu, altoFooter]);

  return (
    <>
          {/* Tipografía: Cabinet Grotesk (Fontshare, libre) en títulos, números y frases grandes;
              Inter en el texto. Sin Welth Catritz en esta plantilla. */}
          <style>{`
            @import url('https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700,800&display=swap');
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&display=swap');
            body, #smooth-content, .footer-creador, nav { font-family: 'Inter', system-ui, sans-serif; }
            #smooth-content h1, #smooth-content h2, #smooth-content h3, .footer-creador h2,
            #smooth-content [class*="text-4xl"], #smooth-content [class*="text-5xl"], #smooth-content [class*="text-6xl"],
            #smooth-content [class*="text-7xl"], #smooth-content [class*="text-8xl"], #smooth-content [class*="text-[44px]"],
            #smooth-content .rw_item, .footer-creador [class*="text-3xl"], nav [class*="text-[22px]"] {
              font-family: 'Cabinet Grotesk', 'Inter', system-ui, sans-serif; font-weight: 700; letter-spacing: -0.025em;
            }
            /* «Portafolio» ocupa todo el ancho de la pantalla */
            #smooth-content .portada-palabra { font-size: 21.6vw; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; }
            .portada .sticker-cae { position: absolute; left: 0; top: 0; width: 96px; height: 96px; pointer-events: none; z-index: 5; will-change: transform; }
            /* Stickers dentro del texto de «Sobre mí» */
            #smooth-content .sm-icono img { display: inline-block; height: 0.82em; width: auto; vertical-align: -0.1em; margin: 0 0.04em; }
            /* Marcatextos: franja lima que se pinta de izquierda a derecha (--m va de 0 a 1 con el scroll) */
            #smooth-content .sm-marca { background-image: linear-gradient(transparent 52%, #DCF56F 52%, #DCF56F 92%, transparent 92%);
              background-repeat: no-repeat; background-size: calc(var(--m, 0) * 100%) 100%; -webkit-box-decoration-break: clone; box-decoration-break: clone; padding: 0 0.06em; }
            #smooth-content .t-quote { font-family: 'Cabinet Grotesk', 'Inter', sans-serif; font-weight: 500; letter-spacing: -0.01em; }
            /* Frase larga de «Sobre mí»: Cabinet en peso medio para que respire */
            #smooth-content #sobre-mi-title { font-weight: 500; letter-spacing: -0.02em; }
          `}</style>
          <LandingNavbar isLanding />

      {/* Footer revelado (como ugc-v25): en compu el footer queda fijo DETRÁS y la página se
          desliza hacia arriba descubriéndolo; al final hay un hueco del alto del footer. El
          wrapper deja pasar los clics al footer (pointer-events) y solo <main> los recibe. */}
      <div id="smooth-wrapper" style={{ overflow: "hidden", position: "fixed", width: "100%", height: "100%", top: 0, left: 0, zIndex: 1, pointerEvents: esCompu ? "none" : undefined }}>
        <div id="smooth-content" className="split-safe text-black dark:text-white font-sans" style={{ pointerEvents: esCompu ? "none" : undefined }}>
        <main className="relative bg-white dark:bg-[#0E0E10]" style={{ pointerEvents: "auto" }}>

          {/* PORTADA: dividida en dos, arriba la foto completa (centrada en sus ojos) y abajo
              «Portafolio» gigante a todo el ancho */}
          <section ref={portadaRef} className="portada relative z-10 flex flex-col overflow-hidden bg-white pt-[76px] dark:bg-[#0E0E10] md:grid md:h-[100svh] md:min-h-[560px] md:grid-rows-2 md:pt-0">
            {/* Velo que oscurece la portada mientras «Sobre mí» sube encima */}
            <div ref={veloPortadaRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 bg-black opacity-0" />
            {/* En celular la foto va más chica (4:5) y abajo del navbar; en compu llena la mitad de arriba */}
            <div className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:min-h-0">
              <img
                src="/laura/portada.webp"
                alt="Laura asomándose entre las persianas azules, con lentes redondos"
                width={2000}
                height={1116}
                {...{ fetchpriority: "high" }}
                className="absolute inset-0 h-full w-full object-cover object-[48%_46%]"
              />
            </div>
            {/* Mitad de abajo: «Portafolio» centrado; al mover el cursor caen stickers */}
            <div ref={lluviaRef} className="relative flex items-center justify-center">
              <h1 ref={palabraRef} aria-label="Portafolio" className="no-split portada-palabra relative z-[1] w-full overflow-hidden px-[2vw] pt-[1.2vw] pb-[0.6vw] text-center leading-[0.8] text-black dark:text-white">
                {"Portafolio".split("").map((l, i) => (
                  // La «r» lleva un poco de aire extra para que no toque la «t»
                  <span key={i} aria-hidden="true" className="pf-letra inline-block" style={l === "r" ? { marginRight: "0.03em" } : undefined}>{l}</span>
                ))}
              </h1>
            </div>
          </section>

          {/* SOBRE MÍ: frase grande a todo el ancho que se enciende palabra por palabra con el
              scroll, y abajo datos cortos (de dónde es, experiencia, reconocimientos, idiomas) */}
          <section id="sobre-mi" aria-labelledby="sobre-mi-title" className="relative z-20 w-full bg-white px-6 pt-28 pb-16 dark:bg-[#0E0E10] md:px-10 md:pt-40 md:pb-24">
            <div className="mx-auto max-w-[1400px]">
              <p className="text-sm font-light text-black/50 dark:text-white/50">Sobre mí</p>
              <h2 ref={sobreMiRef} id="sobre-mi-title" className="no-split mt-6 text-[34px] font-normal leading-[1.08] tracking-[-0.035em] text-black [text-wrap:pretty] dark:text-white sm:text-5xl md:text-6xl lg:text-[76px] xl:text-[88px]">
                {SOBRE_MI.map((pz, i) =>
                  "icono" in pz ? (
                    <span key={i} className="sm-palabra sm-icono" aria-hidden="true"><img src={`/laura/stickers/${pz.icono}.svg`} alt="" draggable={false} /> </span>
                  ) : "marca" in pz ? (
                    <span key={i}><span className="sm-marca">{pz.marca.split(" ").map((w, k) => <span key={k} className="sm-palabra">{w} </span>)}</span> </span>
                  ) : (
                    pz.p.split(" ").map((w, k) => <span key={`${i}-${k}`} className="sm-palabra">{w} </span>)
                  ),
                )}
              </h2>
              <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 md:mt-20 md:grid-cols-4 md:gap-10">
                {DATOS_SOBRE_MI.map((d) => (
                  <div key={d.t}>
                    <dt className="text-xs font-light text-black/45 dark:text-white/45">{d.t}</dt>
                    <dd className="mt-2 text-base font-normal leading-snug text-black [text-wrap:balance] dark:text-white md:text-lg">{d.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* ELEGIDA POR: dentro de «Sobre mí», con los logos más grandes */}
            <div className="mx-auto max-w-6xl pt-20 pb-6 md:pt-28" aria-label={t("home.landing.trusted_by")}>
              <p className="text-center text-sm font-light text-black/50 dark:text-white/50 md:text-base">
                {t("home.landing.trusted_by")}
              </p>
              <div className="mx-auto mt-10 max-w-5xl md:mt-16">
                <LogosRotativos logos={MARCAS} scale={2.2} />
              </div>
            </div>
          </section>

          {/* «CREAR»: fichas girando alrededor de la chica, atado al scroll */}
          <CrearScrollSection />

          {/* QUÉ VAS A CREAR · PLANES · PREGUNTAS FRECUENTES */}
          <HomeSections
            beforeFaq={
              /* Un solo degradado (blanco → crema) detrás de Testimonios y de «Ideas que se vuelven video» */
              <div className="bg-[linear-gradient(180deg,#FEFDFB_0%,#FEF5F0_100%)] dark:bg-none dark:bg-[#0E0E10]">
              {/* TESTIMONIOS (mwg_effect025) */}
              <Testimonios />

              {/* DESCUBRE CONEXIONES (mwg_effect016) */}
              <section ref={orbitSectionRef} className="mwg_effect016 relative z-10 w-full hidden md:block" style={{ background: "transparent" }}>
                <div className="pin-height">
                  <div className="container">
                    <h2 className="scroll-text text-black dark:text-white text-4xl md:text-7xl lg:text-[90px] font-normal tracking-tight">
                      Ideas que se<br />vuelven video
                    </h2>
                    {swirlImages.slice(0, 8).map((src, idx) => (
                      <div 
                        key={idx} 
                        className="media-wrapper"
                        style={{ zIndex: idx === 0 ? 10 : 1 }}
                      >
                        <img src={src} alt="" className="media" />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
              </div>
            }
          />

          {/* Pie de la creadora, al final de la página (siempre visible) */}
        </main>
          {esCompu ? (
            <div ref={huecoRef} aria-hidden="true" style={{ height: altoFooter, pointerEvents: "none" }} />
          ) : (
            <LandingFooter themed variant="creator" />
          )}
        </div>
      </div>
      {esCompu && (
        <div ref={footerFijoRef} className="fixed inset-x-0 bottom-0 z-0">
          <LandingFooter themed variant="creator" />
        </div>
      )}
    </>
  );
};

export default Landing;
