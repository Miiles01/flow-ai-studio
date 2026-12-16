import { useEffect, useRef, useState } from "react";
import { Pipette } from "lucide-react";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const hexToRgb = (hex: string) => {
  const c = hex.replace("#", "").padEnd(6, "0").slice(0, 6);
  return { r: parseInt(c.slice(0, 2), 16), g: parseInt(c.slice(2, 4), 16), b: parseInt(c.slice(4, 6), 16) };
};
const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0")).join("").toUpperCase();

const rgbToHsv = (r: number, g: number, b: number) => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max };
};

const hsvToHex = (h: number, s: number, v: number) => {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
};

const primerHex = (valor: string) => valor.match(/#[0-9a-f]{6}/i)?.[0] ?? "#4059F1";
const paradaDe = (valor: string, i: number) => valor.match(/#[0-9a-f]{6}/gi)?.[i] ?? "#4059F1";
const anguloDe = (valor: string) => Number(valor.match(/(\d+)deg/)?.[1] ?? 135);

interface ColorPickerProps {
  valor: string;
  onChange: (v: string) => void;
  onClose: () => void;
  /** Solo color sólido: sin pestañas y sin aplicar nada al abrir (se aplica cuando se elige un color). */
  soloSolido?: boolean;
}

export default function ColorPicker({ valor, onChange, onClose, soloSolido = false }: ColorPickerProps) {
  const esGradiente = valor.startsWith("linear-gradient");
  const [modo, setModo] = useState<"solid" | "gradient">(esGradiente ? "gradient" : "solid");
  const [a, setA] = useState(esGradiente ? paradaDe(valor, 0) : primerHex(valor));
  const [b, setB] = useState(esGradiente ? paradaDe(valor, 1) : "#FCB5B9");
  const [angulo, setAngulo] = useState(esGradiente ? anguloDe(valor) : 135);
  const [parada, setParada] = useState(0);
  const [texto, setTexto] = useState(a);
  const areaRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const activo = modo === "solid" || parada === 0 ? a : b;
  const hsv = rgbToHsv(...(Object.values(hexToRgb(activo)) as [number, number, number]));

  const poner = (hex: string) => {
    const limpio = hex.toUpperCase();
    if (modo === "solid" || parada === 0) setA(limpio);
    else setB(limpio);
    setTexto(limpio);
  };

  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) { primera.current = false; if (soloSolido) return; }
    onChangeRef.current(modo === "solid" ? a : `linear-gradient(${angulo}deg, ${a}, ${b})`);
  }, [modo, a, b, angulo, soloSolido]);

  useEffect(() => setTexto(activo), [activo]);

  const mover = (e: React.PointerEvent) => {
    const r = areaRef.current?.getBoundingClientRect();
    if (!r) return;
    const s = clamp((e.clientX - r.left) / r.width, 0, 1);
    const v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
    poner(hsvToHex(hsv.h, s, v));
  };

  const gotero = async () => {
    const ED = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
    if (!ED) return;
    try {
      const r = await new ED().open();
      poner(r.sRGBHex);
    } catch { /* cancelado */ }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      <div className="fixed left-1/2 top-1/2 z-50 w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[#E5E7EB] bg-card p-4">
        {!soloSolido && <div className="flex gap-6 border-b border-[#E5E7EB] pb-2">
          {(["solid", "gradient"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setModo(m)}
              className={`relative pb-2 text-sm font-light ${modo === m ? "text-foreground" : "text-muted-foreground"}`}
            >
              {m === "solid" ? "Solid color" : "Gradient"}
              {modo === m && <span className="absolute inset-x-0 -bottom-[9px] h-[2px] bg-foreground" />}
            </button>
          ))}
        </div>}

        {modo === "gradient" && (
          <div className="mt-4 space-y-3">
            <div className="flex gap-2">
              {[0, 1].map((i) => (
                <button
                  key={i}
                  onClick={() => setParada(i)}
                  className={`flex flex-1 items-center gap-2 rounded-md border border-solid px-2 py-1.5 text-xs font-light ${parada === i ? "border-foreground" : "border-[#E5E7EB]"}`}
                >
                  <span className="h-4 w-4 rounded-full border border-[#E5E7EB]" style={{ background: i === 0 ? a : b }} />
                  {i === 0 ? "Desde" : "Hacia"}
                </button>
              ))}
            </div>
            <div className="h-6 rounded-md" style={{ background: `linear-gradient(${angulo}deg, ${a}, ${b})` }} />
            <label className="block text-xs font-light text-muted-foreground">
              Ángulo {angulo}°
              <input type="range" min={0} max={360} value={angulo} onChange={(e) => setAngulo(Number(e.target.value))} className="mt-1 w-full accent-black" />
            </label>
          </div>
        )}

        <div
          ref={areaRef}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mover(e); }}
          onPointerMove={(e) => { if (e.buttons === 1) mover(e); }}
          className="relative mt-4 h-36 w-full cursor-crosshair touch-none rounded-md"
          style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
        >
          <span
            className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
            style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
          />
        </div>

        <input
          type="range"
          min={0}
          max={360}
          value={hsv.h}
          onChange={(e) => poner(hsvToHex(Number(e.target.value), hsv.s, hsv.v))}
          className="mt-4 h-3 w-full cursor-pointer appearance-none rounded-full"
          style={{ background: "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)" }}
        />

        <div className="mt-4 flex items-center gap-2">
          <span className="h-8 w-8 shrink-0 rounded-full border border-[#E5E7EB]" style={{ background: activo }} />
          <input
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              if (/^#?[0-9a-f]{6}$/i.test(e.target.value)) poner(e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`);
            }}
            className="h-9 min-w-0 flex-1 rounded-md border border-solid border-[#E5E7EB] bg-transparent px-3 text-sm font-light uppercase outline-none focus:border-foreground"
          />
          <button onClick={gotero} aria-label="Tomar color de la pantalla" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-solid border-[#E5E7EB] hover:bg-miiles-gray-50">
            <Pipette className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}
