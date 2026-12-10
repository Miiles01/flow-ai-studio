import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ImagePlus, Loader2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

const VIEW = 280; // tamaño del círculo en pantalla
const OUT = 512;  // tamaño final de la foto

type Props = { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: (blob: Blob) => Promise<void> };

/** Arrastra o elige una foto, recórtala en círculo y entrega un WebP ligero. */
export default function AvatarCropDialog({ open, onOpenChange, onConfirm }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => { if (!open) { setImg(null); setZoom(1); setPos({ x: 0, y: 0 }); setError(""); } }, [open]);

  const base = img ? VIEW / Math.min(img.width, img.height) : 1;
  const scale = base * zoom;
  const clamp = (p: { x: number; y: number }, s = scale) => {
    if (!img) return p;
    const mx = Math.max(0, (img.width * s - VIEW) / 2), my = Math.max(0, (img.height * s - VIEW) / 2);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  };

  const load = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Solo se permiten imágenes"); return; }
    if (file.size > 20 * 1024 * 1024) { setError("La imagen pesa más de 20 MB"); return; }
    setError("");
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => { setImg(i); setZoom(1); setPos({ x: 0, y: 0 }); };
    i.onerror = () => setError("No se pudo leer la imagen");
    i.src = url;
  };

  const setZoomClamped = (z: number) => { const nz = Math.min(4, Math.max(1, z)); setZoom(nz); setPos((p) => clamp(p, base * nz)); };

  const save = async () => {
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = c.height = OUT;
    const ctx = c.getContext("2d")!;
    const k = OUT / VIEW;
    const w = img.width * scale * k, h = img.height * scale * k;
    ctx.drawImage(img, OUT / 2 - w / 2 + pos.x * k, OUT / 2 - h / 2 + pos.y * k, w, h);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.82));
    if (!blob) { setError("No se pudo preparar la foto"); return; }
    setSaving(true);
    try { await onConfirm(blob); onOpenChange(false); } catch { setError("Error al subir la foto"); }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="max-w-md rounded-[24px] border border-miiles-gray-200 bg-white p-6 shadow-none dark:border-white/10 dark:bg-[hsl(222,20%,11%)]">
        <DialogTitle className="text-lg font-normal text-foreground">{img ? "Ajusta tu foto" : "Foto de perfil"}</DialogTitle>

        {!img ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); load(e.dataTransfer.files?.[0]); }}
            className={`mt-2 flex h-64 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition-colors ${dragOver ? "border-miiles-blue bg-miiles-blue-light/50" : "border-miiles-gray-200 hover:bg-miiles-gray-50 dark:border-white/15 dark:hover:bg-white/5"}`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-miiles-gray-50 dark:bg-white/10"><ImagePlus className="h-5 w-5 text-foreground" /></span>
            <span className="text-sm font-light text-foreground">Arrastra tu foto aquí</span>
            <span className="text-xs font-light text-muted-foreground">o <span className="underline">selecciónala desde tus archivos</span></span>
          </button>
        ) : (
          <div className="mt-2 space-y-5">
            <div
              className="relative mx-auto cursor-grab touch-none overflow-hidden rounded-2xl bg-miiles-gray-100 active:cursor-grabbing dark:bg-black"
              style={{ width: VIEW + 40, height: VIEW + 40 }}
              onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; }}
              onPointerMove={(e) => { const d = drag.current; if (d) setPos(clamp({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y })); }}
              onPointerUp={() => (drag.current = null)}
              onWheel={(e) => setZoomClamped(zoom - e.deltaY * 0.002)}
            >
              <img src={img.src} alt="Vista previa" draggable={false} className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                style={{ width: img.width * scale, height: img.height * scale, transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))` }} />
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
                style={{ width: VIEW, height: VIEW, boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)" }} />
            </div>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Alejar" onClick={() => setZoomClamped(zoom - 0.25)} disabled={zoom <= 1}
                className="rounded-full p-2 text-foreground transition-colors hover:bg-miiles-gray-50 disabled:opacity-30 dark:hover:bg-white/10"><ZoomOut className="h-4 w-4" /></button>
              <Slider aria-label="Zoom" min={1} max={4} step={0.01} value={[zoom]} onValueChange={([z]) => setZoomClamped(z)} />
              <button type="button" aria-label="Acercar" onClick={() => setZoomClamped(zoom + 0.25)} disabled={zoom >= 4}
                className="rounded-full p-2 text-foreground transition-colors hover:bg-miiles-gray-50 disabled:opacity-30 dark:hover:bg-white/10"><ZoomIn className="h-4 w-4" /></button>
            </div>
            <p className="text-center text-xs font-light text-muted-foreground">Arrastra para acomodarla · Zoom {Math.round(zoom * 100)}% de 400%</p>
          </div>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />

        {img && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => inputRef.current?.click()} disabled={saving} className="gap-1.5 rounded-full font-light">
              <RotateCcw className="h-4 w-4" /> Cambiar foto
            </Button>
            <Button type="button" onClick={() => void save()} disabled={saving} className="rounded-full bg-black px-6 text-white hover:bg-miiles-pink">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Guardar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
