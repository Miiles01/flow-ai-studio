import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Film, Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudioComponent, type VideoFormat } from "@/lib/studioComponents";
import { useTheme } from "@/contexts/ThemeContext";

/** Mount with the resource slug as key so media and controls restart together. */
export function ComponentPreview({ component, format = "9:16", onFormat }: { component: StudioComponent; format?: VideoFormat; onFormat?: (f: VideoFormat) => void }) {
  const { isDark } = useTheme();
  const has169 = !!component.preview_video_url_169;
  const wide = has169 && format === "16:9";
  const src = wide ? component.preview_video_url_169! : component.preview_video_url;
  const poster = (wide ? component.poster_url_169 : component.poster_url) ?? undefined;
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
  return <section className="flex min-w-0 flex-col items-center gap-5 py-6 lg:h-full lg:min-h-0 lg:py-3" aria-label={label("preview")}>
    {/* el video se centra en el espacio libre; la barra de abajo queda fija en su lugar con cualquier medida */}
    <div className="flex w-full min-h-0 flex-1 items-center justify-center lg:h-0">
    <div className={`relative overflow-hidden rounded-lg bg-card ${wide ? "studio-component-video-wide aspect-video" : "studio-component-video aspect-[9/16]"}`}>
      <video key={src} ref={video} src={src} poster={poster} autoPlay muted loop playsInline preload="auto" className="h-full w-full object-contain" aria-label={component.title}
        onPlaying={() => { setPlaying(true); setLoading(false); }} onPause={() => setPlaying(false)} onCanPlay={() => setLoading(false)} onError={() => { setFailed(true); setLoading(false); }} />
      {loading && <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-foreground" aria-label={label("loading")} /></div>}
      {failed && <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-card p-5 text-center text-foreground"><Film /><p className="text-sm">{label("videoError")}</p><Button variant="secondary" onClick={() => { setFailed(false); setLoading(true); video.current?.load(); }}><RotateCcw />{label("retry")}</Button></div>}
    </div>
    </div>
    <div className="flex shrink-0 items-center gap-3 rounded-full bg-card px-3 py-1.5">
      <Button variant="ghost" size="icon" onClick={toggle} disabled={failed} aria-label={label(playing ? "pause" : "play")} title={label(playing ? "pause" : "play")} className="h-8 w-8 rounded-full focus-visible:ring-2 focus-visible:ring-ring">{playing ? <Pause /> : <Play />}</Button>
      {has169 ? (
        <span role="radiogroup" aria-label={label("format")} className="flex items-center gap-0.5">
          {(["9:16", "16:9"] as VideoFormat[]).map((f) => {
            const on = format === f;
            return <button key={f} type="button" role="radio" aria-checked={on} onClick={() => { if (!on) { setLoading(true); setFailed(false); onFormat?.(f); } }}
              className={`h-7 rounded-full px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${on ? (isDark ? "bg-white text-black" : "bg-black text-white") : "font-light text-muted-foreground hover:text-foreground"}`}>{f}</button>;
          })}
        </span>
      ) : <span className="text-xs font-light text-muted-foreground">9:16</span>}
      <span className="h-4 w-px bg-foreground/10" />
      <span className="pr-1 text-xs font-light text-muted-foreground">{label("preview")}</span>
    </div>
  </section>;
}