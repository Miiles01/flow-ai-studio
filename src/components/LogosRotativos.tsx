import { useEffect, useState } from "react";
import { brandLogos, brandLogoScale } from "@/lib/brandLogos";

/*
  «Elegido por»: en lugar del carrusel que se movía (y se trababa), se ven 3 logos fijos
  y cada ~2.8 s cambian a los 3 siguientes. Cada logo usa su escala óptica (brandLogoScale)
  para que los de letra gruesa no se vean más grandes que los demás. Cada logo sale hacia arriba con un leve
  desenfoque y entra el nuevo desde abajo, uno tras otro (escalonado).
  Se usa en el home, Afiliados, Clínicas y Agentes.
*/

const PER_GROUP = 3;
const EVERY = 2800; // ms entre cambios

/*
  Tamaño óptico: se mide la tinta real de cada SVG (sin el aire transparente del
  diseño). Los de adentro llevan aire (Adidas, Samsung) o son cuadrados (Vichy),
  así que se suben para que la tinta de todos mida los mismos 26 px de alto.
*/
const ALTO: Record<string, number> = {
  "adidas-13.svg": 57,
  "bershka-1.svg": 26,
  "chanel-2.svg": 26,
  "chanel.svg": 26,
  "dji-1.svg": 26,
  "la-roche-posay.svg": 26,
  "loreal.svg": 26,
  "pull-bear-2.svg": 26,
  "samsung-8.svg": 52,
  "shein.svg": 26,
  "spotify-logo.svg": 26,
  "versace.svg": 26,
  "vichy-laboratoires.svg": 30,
  "vichy.svg": 26,
  "vogue.svg": 26,
  "zara.svg": 26,
  "zoah-1.svg": 26,
};

type Props = { logos?: string[]; imgClassName?: string; className?: string; scale?: number };

const LogosRotativos = ({ logos = brandLogos, imgClassName = "", className = "", scale = 1 }: Props) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (logos.length <= PER_GROUP) return;
    let id: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!id) id = setInterval(() => setStep((s) => s + 1), EVERY); };
    const stop = () => { if (id) { clearInterval(id); id = null; } };
    // No gira con la pestaña oculta (así no se acumulan cambios al volver)
    const onVis = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => { stop(); document.removeEventListener("visibilitychange", onVis); };
  }, [logos.length]);

  const at = (s: number, i: number) => logos[(s * PER_GROUP + i) % logos.length];

  // Proporción real (ancho/alto) de cada archivo, medida al cargar
  const [ratios, setRatios] = useState<Record<string, number>>({});
  useEffect(() => {
    logos.forEach((src) => {
      const im = new Image();
      im.onload = () => { if (im.naturalWidth && im.naturalHeight) setRatios((r) => ({ ...r, [src]: im.naturalWidth / im.naturalHeight })); };
      im.src = src;
    });
  }, [logos]);
  // Alto de cada logo: tinta igual para todos los de la lista; los demás siguen
  // usando su escala de antes.
  // Tamaño óptico parejo: cada logo ocupa más o menos la misma ÁREA de tinta.
  // Los compactos (DJI, Vichy) quedan más bajitos y los anchos (La Roche-Posay) más
  // delgados. Va en % del alto del espacio, así escala igual en compu y en celular.
  // `extra` corrige los SVG con aire transparente adentro (Adidas, Samsung).
  const h = (logo: string) => {
    const archivo = logo.split("/").pop() ?? "";
    const extra = (ALTO[archivo] ?? 26) / 26;
    const r = ratios[logo];
    if (!r) return `${(brandLogoScale[logo] ?? 0.5) * 100}%`;
    const tinta = r * extra; // proporción de la tinta visible
    const alto = Math.min(78, 56 * Math.sqrt(2.6 / tinta));
    return `${(alto * extra).toFixed(1)}%`;
  };

  return (
    <div
      className={`logos-rotativos grid grid-cols-1 items-center gap-7 md:grid-cols-3 md:gap-14 ${className}`}
      style={{ ["--lr-alto" as string]: `${1.75 * scale}rem` } as React.CSSProperties}
    >
      <style>{`
        .logos-rotativos .slot{position:relative;height:var(--lr-alto, 1.75rem);display:flex;align-items:center;justify-content:center}
        .logos-rotativos .slot img{position:absolute;max-width:100%;width:auto;object-fit:contain}
        /* Todo negro: el filtro va en el bloque para que la animación (que usa filter) no lo borre */
        .logos-rotativos{filter:brightness(0)}
        .dark .logos-rotativos{filter:invert(1) brightness(1.6)}
        @keyframes lr-in{from{opacity:0;transform:translateY(55%);filter:blur(4px)}to{opacity:1;transform:none;filter:blur(0)}}
        @keyframes lr-out{from{opacity:1;transform:none;filter:blur(0)}to{opacity:0;transform:translateY(-55%);filter:blur(4px)}}
        .logos-rotativos .lr-in{animation:lr-in .55s cubic-bezier(.22,1,.36,1) both}
        .logos-rotativos .lr-out{animation:lr-out .4s cubic-bezier(.55,0,1,.45) both}
        @media (max-width:767px){.logos-rotativos .slot{height:calc(var(--lr-alto, 1.5rem) * 1.05)}}
        @media (prefers-reduced-motion:reduce){.logos-rotativos .lr-in,.logos-rotativos .lr-out{animation:none}.logos-rotativos .lr-out{opacity:0}}
      `}</style>
      {Array.from({ length: PER_GROUP }, (_, i) => (
        <div key={i} className="slot">
          {step > 0 && (
            <img key={`out-${step}`} src={at(step - 1, i)} alt="" aria-hidden="true"
              className={`lr-out ${imgClassName}`} style={{ animationDelay: `${i * 90}ms`, height: h(at(step - 1, i)) }} />
          )}
          <img key={`in-${step}`} src={at(step, i)} alt=""
            className={`${step > 0 ? "lr-in" : ""} ${imgClassName}`} style={{ animationDelay: `${120 + i * 90}ms`, height: h(at(step, i)) }} />
        </div>
      ))}
    </div>
  );
};

export default LogosRotativos;
