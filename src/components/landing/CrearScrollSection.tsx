import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslation } from "react-i18next";
import { langOf } from "@/i18n";

/*
  Sección «Crear» del home (va debajo de «Elegido por»).
  Adaptada del paquete «miiles-seccion-2» (escena de Remotion «EscenaRueda»):
  - Fondo de cielo, la palabra «Crear» (Welth Catritz) y la chica recortada encima.
  - Un tren de 10 fichas entra desde la derecha, rodea a la chica en un aro 3D
    (la mitad de enfrente pasa delante de ella) y sale por la izquierda.
  - Todo va atado al scroll: el escenario se fija (pin de ScrollTrigger, porque
    ScrollSmoother rompe position:sticky) mientras se recorre la sección.
  - La palabra se escribe letra a letra al entrar y se borra al salir.
  La palabra se traduce con el idioma de la web: Crear / Build / Faire / Criar.
*/

const WORDS: Record<string, string> = { es: "Laura", en: "Laura", fr: "Laura", pt: "Laura" };
const ARIA: Record<string, string> = {
  es: "La palabra Laura sobre un cielo azul, con una chica al centro y fichas de Miiles girando a su alrededor",
  en: "The word Laura over a blue sky, with a girl in the center and Miiles cards circling around her",
  fr: "Le mot Laura sur un ciel bleu, avec une jeune fille au centre et des cartes Miiles qui tournent autour d'elle",
  pt: "A palavra Laura sobre um céu azul, com uma garota ao centro e cartões da Miiles girando ao redor dela",
};

const BASE = "/scroll-crear/";
// Las 10 fichas en el orden del diseño (la 03 y la 07 giran sobre sí mismas)
// Tarjetas tipo V17 (herramientas de una creadora UGC): comentario, guion, kit de marca, archivo, métricas…
const CARDS: { src: string; transparent?: boolean }[] = [
  { src: "/ugc-cards/tareas.webp" },
  { src: "/ugc-cards/instagram.webp" },
  { src: "/ugc-cards/kit.webp" },
  { src: "/ugc-cards/metricas.webp" },
  { src: "/laura/stickers/flor-azul.svg", transparent: true },
  { src: "/ugc-cards/comentario.webp" },
  { src: "/ugc-cards/archivo.webp" },
  { src: "/laura/stickers/chispa-rosa.svg", transparent: true },
  { src: "/ugc-cards/youtube.webp" },
  { src: "/ugc-cards/voz.webp" },
];
// Los stickers giran sobre sí mismos con el scroll (como la estrella y la chispa de miiles.app)
const SPIN: number[] = [4, 7];

// Constantes de la escena original (espacio de 1080 de ancho)
const N = CARDS.length;
const CARD = 215, RADIO = 490, TILT = 17, PERSP = 1500;
const VUELTAS = 1, LENTO = 0.3, RAPIDO = 0.45, FRAMES = 222;
const PEND = 0.15, PEND_SUAVE = 260, PEND_TOPE = 420;

const CrearScrollSection = () => {
  const { i18n } = useTranslation();
  const lang = langOf(i18n.language);
  const word = WORDS[lang] || WORDS.es;

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const compRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, comp = compRef.current;
    const wordEl = wordRef.current, back = backRef.current, front = frontRef.current;
    if (!root || !stage || !comp || !wordEl || !back || !front) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Palabra: Type al entrar, en reversa al salir ---------- */
    let visible = 0, done = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stop = () => { if (timer) { clearTimeout(timer); timer = null; } };
    const chars = Array.from(word);
    wordEl.textContent = "";
    // Mismo tamaño en todos los idiomas; FR se queda en 37.05cqw como en el original
    wordEl.style.setProperty("--word-size", (lang === "fr" ? 37.05 : 185.25 / chars.length).toFixed(2) + "cqw");
    const letters = chars.map((c) => {
      const s = document.createElement("span");
      s.className = "crear-letra";
      s.textContent = c;
      s.style.opacity = reduce ? "1" : "0";
      wordEl.appendChild(s);
      return s;
    });
    if (reduce) { visible = letters.length; done = true; }
    const playType = () => {
      if (visible >= letters.length) { done = true; return; }
      stop();
      timer = setTimeout(function step() {
        letters[visible].style.opacity = "1";
        visible++;
        if (visible >= letters.length) { done = true; timer = null; return; }
        timer = setTimeout(step, 150);
      }, visible === 0 ? 250 : 80);
    };
    const playReverse = () => {
      stop(); done = false;
      if (visible === 0) return;
      timer = setTimeout(function step() {
        visible--;
        letters[visible].style.opacity = "0";
        if (visible === 0) { timer = null; return; }
        timer = setTimeout(step, 110);
      }, 60);
    };

    /* ---------- Rueda: camino del tren de fichas ---------- */
    let RECTA = 1300;
    const sx0 = comp.clientWidth ? comp.clientWidth / 1080 : 0;
    if (sx0 > 0) RECTA = Math.max(RECTA, Math.ceil(window.innerWidth / 2 / sx0 / 0.72) + 160);
    const C = 2 * Math.PI * RADIO, SEP = C / N;
    const TOTAL = RECTA + VUELTAS * C + (N - 1) * SEP + RECTA;
    const S2 = RECTA + VUELTAS * C;
    const FRENO_A = RECTA + C * 0.3, FRENO_B = RECTA + C * 0.78;
    const suave = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    const vel = (d: number) => RAPIDO - (RAPIDO - LENTO) * suave(FRENO_A, FRENO_A + 500, d) * (1 - suave(FRENO_B, FRENO_B + 500, d));
    // Tabla tiempo→distancia (lento al frente de ella, más rápido en las rectas)
    const tabla = [0];
    { let t = 0; for (let d = 0; d < TOTAL; d += 10) { t += 10 / vel(d); tabla.push(t); } }
    const tTotal = tabla[tabla.length - 1];
    const cabezaDe = (rp: number) => {
      const obj = rp * tTotal;
      let lo = 0, hi = tabla.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (tabla[mid] < obj) lo = mid + 1; else hi = mid; }
      const i = Math.max(1, lo), t0 = tabla[i - 1], t1 = tabla[i];
      return (i - 1 + (t1 > t0 ? (obj - t0) / (t1 - t0) : 0)) * 10;
    };
    const rpDe = (d: number) => tabla[Math.max(0, Math.min(tabla.length - 1, Math.round(d / 10)))] / tTotal;
    const RP_INI = rpDe(RECTA + SEP * 0.55);
    const RP_FIN = rpDe(S2 + (N - 1) * SEP + RECTA * 0.2);
    const RP_ANTES = rpDe(RECTA - 500);
    const RP_EXTREMO = 1;
    const inclina = (d: number) => {
      const v = Math.max(0, d);
      return Math.min(PEND_TOPE, v < PEND_SUAVE ? (PEND * v * v) / (2 * PEND_SUAVE) : PEND * (v - PEND_SUAVE / 2));
    };
    const punto = (s: number, tilt: number) => {
      const atrasY = -RADIO * Math.sin(tilt), atrasZ = -RADIO * Math.cos(tilt);
      if (s < RECTA) { const d = RECTA - s; return { x: d, y: atrasY - inclina(d), z: atrasZ }; }
      if (s < S2) {
        const th = Math.PI + (s - RECTA) / RADIO, z0 = RADIO * Math.cos(th);
        return { x: RADIO * Math.sin(th), y: z0 * Math.sin(tilt), z: z0 * Math.cos(tilt) };
      }
      const d = s - S2;
      return { x: -d, y: atrasY + inclina(d), z: atrasZ };
    };

    // Crear las fichas una sola vez
    back.replaceChildren(); front.replaceChildren();
    const fichas = CARDS.map((c) => {
      const el = document.createElement("div");
      el.className = "crear-ficha";
      if (c.transparent) el.style.background = "transparent";
      const img = document.createElement("img");
      img.src = c.src.startsWith("/") ? c.src : BASE + c.src; img.alt = ""; img.decoding = "async";
      el.appendChild(img);
      back.appendChild(el);
      return el;
    });

    const render = (rp: number) => {
      const W = comp.clientWidth, H = comp.clientHeight;
      if (!W) return;
      const sx = W / 1080, cy = H * 0.75, fase = rp * FRAMES;
      const tilt = ((TILT + Math.sin(fase / 22) * 3) * Math.PI) / 180;
      const ladeo = Math.sin(fase / 30) * 2.5;
      const cabeza = cabezaDe(rp);
      const giro = (rp - RP_INI) * 540;
      const finFade = Math.max(W * 0.5 + 1, window.innerWidth * 0.5);
      for (let i = 0; i < N; i++) {
        const p = punto(cabeza - i * SEP, tilt);
        const k = PERSP / (PERSP - p.z);
        const w = CARD * k * sx;
        const el = fichas[i];
        el.style.left = (W / 2 + p.x * k * sx - w / 2).toFixed(1) + "px";
        el.style.top = (cy + p.y * k * sx - w / 2).toFixed(1) + "px";
        el.style.width = el.style.height = w.toFixed(1) + "px";
        el.style.borderRadius = (14 * k * sx).toFixed(1) + "px";
        el.style.transform = "rotate(" + (ladeo + (SPIN.includes(i) ? giro : 0)).toFixed(2) + "deg)";
        el.style.zIndex = String(Math.round(p.z) + 2000);
        // Se ve entera dentro del frame y se apaga al cruzar el blanco hacia el borde
        const dist = Math.abs(p.x * k * sx);
        let op = 1;
        if (dist > W * 0.5) { const u = Math.min(1, (dist - W * 0.5) / (finFade - W * 0.5)); op = 1 - u * u * (3 - 2 * u); }
        el.style.opacity = op.toFixed(3);
        const dest = p.z < 0 ? back : front;
        if (el.parentNode !== dest) dest.appendChild(el);
      }
    };

    if (reduce) {
      const rest = (RP_INI + RP_FIN) / 2;
      render(rest);
      const onResize = () => render(rest);
      window.addEventListener("resize", onResize);
      return () => { window.removeEventListener("resize", onResize); stop(); };
    }

    /* ---------- Celular: corre sola, como un video ----------
       En celular el scroll atado al pin se trababa: aquí la imagen se queda
       quieta a tamaño completo y, al entrar a la sección, se escribe la palabra
       y el carrusel pasa una vez solo. Al salir se reinicia y vuelve a correr
       la próxima vez que se llegue. */
    if (window.matchMedia("(max-width: 767px)").matches) {
      const DURACION = 9000; // ms del recorrido completo del tren
      comp.style.setProperty("--card-scale", "1");
      let raf = 0, t0 = 0;
      const startRp = RP_ANTES, endRp = RP_EXTREMO;
      render(startRp);
      const frame = (now: number) => {
        if (!t0) t0 = now;
        const u = Math.min(1, (now - t0) / DURACION);
        render(startRp + u * (endRp - startRp));
        if (u < 1) raf = requestAnimationFrame(frame);
      };
      const play = () => { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); playType(); };
      const reset = () => { cancelAnimationFrame(raf); render(startRp); playReverse(); };
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) play(); else reset(); });
      }, { threshold: 0.45 });
      io.observe(comp);
      return () => { io.disconnect(); cancelAnimationFrame(raf); stop(); };
    }

    /* ---------- Scroll (compu y tablet) ---------- */
    const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const update = () => {
      const vh = window.innerHeight, rect = root.getBoundingClientRect();
      // El frame completo crece de 0.72 a 1 mientras la sección llega
      const grow = clamp((vh - rect.top) / vh);
      comp.style.setProperty("--card-scale", (0.72 + 0.28 * (1 - Math.pow(1 - grow, 3))).toFixed(4));
      const rp = rect.height > vh ? clamp(-rect.top / (rect.height - vh)) : 0;
      if (rect.top > 0) render(RP_ANTES + clamp((vh - rect.top) / vh) * (RP_INI - RP_ANTES));
      else if (rp < 1) render(RP_INI + rp * (RP_FIN - RP_INI));
      else render(RP_FIN + clamp((vh - rect.bottom) / vh) * (RP_EXTREMO - RP_FIN));
    };

    const ctx = gsap.context(() => {
      // Pin del escenario mientras se recorre la sección (como «Descubre conexiones»)
      ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom", pin: stage });
      ScrollTrigger.create({ trigger: root, start: "top bottom", end: "bottom top", onUpdate: update, onRefresh: update });
      // Type: se escribe al tener el escenario en pantalla y se borra al salir
      ScrollTrigger.create({
        trigger: root, start: "top 40%", end: "bottom 60%",
        onEnter: () => { if (!done) playType(); }, onEnterBack: () => { if (!done) playType(); },
        onLeave: playReverse, onLeaveBack: playReverse,
      });
    }, root);

    update();
    const imgs = Array.from(root.querySelectorAll("img"));
    let pending = imgs.filter((im) => !im.complete).length;
    const onLoad = () => { pending--; if (pending <= 0) ScrollTrigger.refresh(); };
    imgs.forEach((im) => { if (!im.complete) im.addEventListener("load", onLoad, { once: true }); });

    return () => { stop(); ctx.revert(); imgs.forEach((im) => im.removeEventListener("load", onLoad)); };
  }, [word, lang]);

  return (
    <div ref={rootRef} className="crear-scroll relative z-10 w-full bg-white dark:bg-[#0E0E10]" style={{ overflowX: "clip" }}>
      <style>{`
        .crear-scroll{height:360svh}
        .crear-scroll .crear-stage{height:100svh;display:grid;place-items:center;overflow:visible}
        @media (max-width:767px){
          .crear-scroll{height:auto}
          .crear-scroll .crear-stage{height:auto;padding:10vh 0}
          .crear-scroll .crear-comp{--card-scale:1}
        }
        .crear-scroll .crear-comp{position:relative;width:min(88vw,60svh);aspect-ratio:3/4;overflow:visible;background:#0a4d8f;container-type:size;--card-scale:.72;transform:scale(var(--card-scale));will-change:transform}
        .crear-scroll .capa{position:absolute;inset:0}
        .crear-scroll .capa img{width:100%;height:100%;object-fit:cover;display:block}
        .crear-scroll .capa-texto{z-index:1;display:flex;justify-content:center;pointer-events:none;overflow:hidden}
        .crear-scroll .rueda{position:absolute;inset:0;pointer-events:none}
        .crear-scroll .rueda-atras{z-index:2}
        .crear-scroll .capa-chica{z-index:3}
        .crear-scroll .rueda-frente{z-index:4}
        .crear-scroll .crear-palabra{font-family:'Welth Catritz',serif;font-style:italic;font-weight:400;color:#fff;font-size:var(--word-size,37.05cqw);line-height:1;white-space:nowrap;margin-top:2.5cqh;letter-spacing:-.06em;transform:translateX(-6cqw)}
        .crear-scroll .crear-letra{display:inline-block}
        .crear-scroll .crear-ficha{position:absolute;overflow:hidden;background:#EEEFF2;will-change:left,top,width,height}
        .crear-scroll .crear-ficha img{width:100%;height:100%;object-fit:cover;display:block}
      `}</style>
      <div ref={stageRef} className="crear-stage">
        <div ref={compRef} className="crear-comp" role="img" aria-label={ARIA[lang] || ARIA.es}>
          <div className="capa" style={{ zIndex: 0 }}>
            <img src={BASE + "fondo.webp"} alt="" width={1344} height={1800} loading="lazy" decoding="async" />
          </div>
          <div className="capa capa-texto" aria-hidden="true">
            <div ref={wordRef} className="crear-palabra" />
          </div>
          <div ref={backRef} className="rueda rueda-atras" aria-hidden="true" />
          <div className="capa capa-chica">
            <img src={BASE + "chica.webp"} alt="" width={1344} height={1800} loading="lazy" decoding="async" />
          </div>
          <div ref={frontRef} className="rueda rueda-frente" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

export default CrearScrollSection;
