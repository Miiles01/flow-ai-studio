import { useEffect, useRef } from "react";
import gsap from "gsap";

/*
  Carrusel de imágenes que crecen de izquierda a derecha y se deslizan solas
  (Annnimate «Scale slider», el mismo de wearemiiles.com/ugc-v25). Cada tarjeta
  cuadrada mide según su posición: chica a la izquierda y grande a la derecha,
  todas sobre la misma base. Se mueve solo, acelera un poco con el scroll y
  solo usa transform (no recalcula tamaños en cada cuadro, así no tiembla).
*/

const OVERLAP = 1.5;
const SCROLL_DAMP = 0.9;

type Props = {
  images: string[];
  className?: string;
  minScale?: number;
  autoplay?: number;
  scroll?: number;
  focusY?: number;
  radius?: number;
  count?: number | "auto";
};

const ScaleSlider = ({ images, className = "", minScale = 0.3, autoplay = 0.0016, scroll = 0.0004, focusY = 0.3, radius = 0, count = "auto" }: Props) => {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const els = Array.from(scene.querySelectorAll<HTMLElement>(".scs_card"));
    const cards = els.map((el) => ({ el, img: el.querySelector("img") as HTMLImageElement }));
    const M = cards.length;
    if (M < 3) return;
    const MIN = Math.min(0.8, Math.max(0.05, minScale));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let viewW = 1, viewH = 1, base = 100, vis = 5, R = 1.35, K = 1, XV = 0;
    let travel = 0, lastY = window.scrollY || 0, boost = 0, running = true;

    const phase = () => travel - Math.floor(travel);
    const computeCount = () => {
      if (count !== "auto") return Math.max(3, Math.min(M - 1, count));
      const a = viewW / viewH;
      return a >= 2.2 ? 6 : a >= 1.5 ? 5 : a >= 1 ? 4 : 3;
    };
    const boundary = (k: number) => XV + K * Math.pow(R, phase() - k);

    const position = () => {
      const shift = Math.floor(travel);
      for (let i = 0; i < M; i++) {
        const k = (((i - shift) % M) + M) % M;
        const outer = boundary(k), inner = boundary(k + 1);
        const w = Math.max(outer - inner, 1) + OVERLAP;
        const el = cards[i].el;
        el.style.zIndex = String(vis - k);
        el.style.transform = `translate3d(${(inner - OVERLAP).toFixed(1)}px,0,0) scale(${(w / base).toFixed(5)})`;
      }
    };

    const resize = () => {
      const w = scene.clientWidth, h = scene.clientHeight;
      if (!w || !h) return;
      viewW = w; viewH = h;
      vis = computeCount();
      R = Math.pow(1 / MIN, 1 / (vis - 1));
      K = viewW / (1 - MIN);
      XV = -MIN * K;
      base = K * (R - 1) + OVERLAP;
      const px = base.toFixed(1) + "px";
      cards.forEach((c) => { c.el.style.width = px; c.el.style.height = px; });
      position();
    };

    const frame = () => {
      if (!running) return;
      const y = window.scrollY || 0;
      boost = boost * SCROLL_DAMP + Math.abs(y - lastY) * scroll;
      lastY = y;
      travel -= (reduce ? 0 : autoplay) + boost;
      position();
    };

    cards.forEach((c) => {
      c.img.style.objectPosition = `50% ${(focusY * 100).toFixed(1)}%`;
      if (radius > 0) c.el.style.borderRadius = radius + "px";
    });
    resize();
    cards.forEach((c) => { c.el.style.display = "block"; });

    let t: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(resize, 120); });
    ro.observe(scene);
    // Solo corre mientras se ve (ahorra batería en celular)
    const io = new IntersectionObserver(([e]) => { running = e.isIntersecting && !document.hidden; }, { rootMargin: "100px" });
    io.observe(scene);
    gsap.ticker.add(frame);

    return () => {
      running = false;
      gsap.ticker.remove(frame);
      clearTimeout(t);
      ro.disconnect();
      io.disconnect();
    };
  }, [images, minScale, autoplay, scroll, focusY, radius, count]);

  return (
    <div className={`scs_wrap ${className}`} role="group" aria-roledescription="carousel" aria-label="Fotos de Laura">
      <style>{`
        .scs_wrap{position:relative;width:100%;overflow:hidden}
        .scs_scene{position:absolute;inset:0}
        .scs_card{position:absolute;left:0;bottom:0;display:none;overflow:hidden;transform-origin:0 100%;will-change:transform;backface-visibility:hidden}
        .scs_card img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;-webkit-user-drag:none}
      `}</style>
      <div ref={sceneRef} className="scs_scene">
        {images.map((src) => (
          <div key={src} className="scs_card">
            <img src={src} alt="" draggable={false} loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ScaleSlider;
