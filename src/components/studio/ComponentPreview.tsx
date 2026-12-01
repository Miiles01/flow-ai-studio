import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Film, Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudioComponent } from "@/lib/studioComponents";

/** Mount with the resource slug as key so media and controls restart together. */
export function ComponentPreview({ component }: { component: StudioComponent }) {
  const { t } = useTranslation();
  const label = (key: string) => t(`studioComponent.${key}`);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  async function toggle() {
    const v = video.current;
    if (!v) return;
    if (v.paused) { try { await v.play(); } catch { setPlaying(false); } }
    else v.pause();
  }
  return <section className="flex min-w-0 flex-col items-center justify-center gap-5 py-6 lg:h-full lg:min-h-0 lg:py-3" aria-label={label("preview")}>
    <div className="studio-component-video relative aspect-[9/16] overflow-hidden rounded-lg bg-card shadow-md">
      <video ref={video} src={component.preview_video_url} poster={component.poster_url ?? undefined} autoPlay muted loop playsInline preload="auto" className="h-full w-full object-contain" aria-label={component.title}
        onPlaying={() => { setPlaying(true); setLoading(false); }} onPause={() => setPlaying(false)} onCanPlay={() => setLoading(false)} onError={() => { setFailed(true); setLoading(false); }} />
      {loading && <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-foreground" aria-label={label("loading")} /></div>}
      {failed && <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-card p-5 text-center text-foreground"><Film /><p className="text-sm">{label("videoError")}</p><Button variant="secondary" onClick={() => { setFailed(false); setLoading(true); video.current?.load(); }}><RotateCcw />{label("retry")}</Button></div>}
    </div>
    <div className="flex shrink-0 items-center gap-3 rounded-full bg-card px-3 py-1.5 shadow-sm">
      <Button variant="ghost" size="icon" onClick={toggle} disabled={failed} aria-label={label(playing ? "pause" : "play")} title={label(playing ? "pause" : "play")} className="h-8 w-8 rounded-full focus-visible:ring-2 focus-visible:ring-ring">{playing ? <Pause /> : <Play />}</Button>
      <span className="text-xs font-light text-muted-foreground">9:16</span>
      <span className="h-4 w-px bg-foreground/10" />
      <span className="pr-1 text-xs font-light text-muted-foreground">{label("preview")}</span>
    </div>
  </section>;
}