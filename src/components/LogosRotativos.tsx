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

type Props = { logos?: string[]; imgClassName?: string; className?: string };

const LogosRotativos = ({ logos = brandLogos, imgClassName = "", className = "" }: Props) => {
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
  // Alto de cada logo según su escala óptica (para que todos se vean del mismo tamaño)
  const h = (logo: string) => `${(brandLogoScale[logo] ?? 1) * 100}%`;

  return (
    <div className={`logos-rotativos grid grid-cols-3 items-center gap-6 md:gap-14 ${className}`}>
      <style>{`
        .logos-rotativos .slot{position:relative;height:1.75rem;display:flex;align-items:center;justify-content:center}
        .logos-rotativos .slot img{position:absolute;max-width:100%;width:auto;object-fit:contain}
        @keyframes lr-in{from{opacity:0;transform:translateY(55%);filter:blur(4px)}to{opacity:1;transform:none;filter:blur(0)}}
        @keyframes lr-out{from{opacity:1;transform:none;filter:blur(0)}to{opacity:0;transform:translateY(-55%);filter:blur(4px)}}
        .logos-rotativos .lr-in{animation:lr-in .55s cubic-bezier(.22,1,.36,1) both}
        .logos-rotativos .lr-out{animation:lr-out .4s cubic-bezier(.55,0,1,.45) both}
        @media (max-width:767px){.logos-rotativos .slot{height:1.5rem}}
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
