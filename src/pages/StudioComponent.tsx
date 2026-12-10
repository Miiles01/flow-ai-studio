import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Download, Library, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ComponentLibrary } from "@/components/studio/ComponentLibrary";
import { ComponentPreview } from "@/components/studio/ComponentPreview";
import { componentKind, componentKindLabel } from "@/lib/studioComponentLibrary";
import { usePageSeo } from "@/hooks/usePageSeo";
import { STUDIO_COMPONENTS, buildComponentPrompt, copyText, fetchComponentCode, type VideoFormat } from "@/lib/studioComponents";
import antigravityLogo from "@/assets/ai-logos/antigravity.png.asset.json";
import codexLogo from "@/assets/ai-logos/codex.png.asset.json";
import cursorLogo from "@/assets/ai-logos/cursor.png.asset.json";
import { QuickSettings } from "@/components/QuickSettings";
import { NotificationsBell } from "@/components/NotificationsBell";

const AI_TOOLS = [
  { name: "Claude", logo: "/logos/claude.svg" },
  { name: "Codex", logo: codexLogo.url },
  { name: "Gemini", logo: "/logos/gemini.svg" },
  { name: "Cursor", logo: cursorLogo.url },
  { name: "Antigravity", logo: antigravityLogo.url },
];

export default function StudioComponentPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { t } = useTranslation();
  const label = (key: string) => t(`studioComponent.${key}`);
  const c = STUDIO_COMPONENTS.find(x => x.slug === slug);
  const [busy, setBusy] = useState<"" | "copy" | "download">("");
  const [format, setFormat] = useState<VideoFormat>("9:16");
  const [copiedSlug, setCopiedSlug] = useState<string>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const detailsRef = useRef<HTMLDivElement>(null);
  const [detailsMore, setDetailsMore] = useState(false);
  const checkDetailsMore = () => { const el = detailsRef.current; if (el) setDetailsMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4); };
  useEffect(() => { checkDetailsMore(); const el = detailsRef.current; if (!el || typeof ResizeObserver === "undefined") return; const ro = new ResizeObserver(checkDetailsMore); ro.observe(el); Array.from(el.children).forEach(ch => ro.observe(ch)); return () => ro.disconnect(); });
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>();

  usePageSeo({ title: c ? `${c.title} — Miiles ${label("back")}` : "Miiles Studio", description: c?.description || "" });
  useEffect(() => {
    detailsRef.current?.scrollTo(0, 0);
    if (c) fetchComponentCode(c).catch(() => {});
  }, [c]);
  useEffect(() => () => { clearTimeout(copiedTimer.current); }, []);

  function select(nextSlug: string) {
    setLibraryOpen(false);
    navigate(`/studio/componentes/${nextSlug}`, { replace: true });
  }

  async function copyPrompt() {
    if (!c || busy) return;
    setBusy("copy");
    try {
      const comp = c;
      await copyText(fetchComponentCode(comp).then((code) => buildComponentPrompt(comp, code, comp.preview_video_url_169 ? format : "9:16")));
      setCopiedSlug(c.slug);
      toast.success(label("copied"));
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopiedSlug(undefined), 1800);
    } catch { toast.error(label("copyError")); }
    finally { setBusy(""); }
  }

  async function download() {
    if (!c || busy) return;
    setBusy("download");
    try {
      const code = await fetchComponentCode(c);
      const url = URL.createObjectURL(new Blob([code], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url; a.download = c.code_filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { toast.error(label("downloadError")); }
    finally { setBusy(""); }
  }

  if (!c) return <div className={`${isDark ? "dark" : ""} flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground`}>
    <p className="text-sm font-light">{label("notFound")}</p>
    <Button onClick={() => navigate("/studio")}>{label("toStudio")}</Button>
  </div>;

  const libraryProps = { selectedSlug: c.slug, query, filter, onQuery: setQuery, onFilter: setFilter, onSelect: select };
  const steps = t("studioComponent.steps", { returnObjects: true }) as string[];
  const copied = copiedSlug === c.slug;

  return <div className={`${isDark ? "dark" : ""} studio-component-workspace relative min-h-dvh text-foreground lg:flex lg:h-dvh lg:min-h-0 lg:flex-col lg:overflow-hidden`}>
    <header className="relative z-10 flex h-20 shrink-0 items-center justify-between gap-3 px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" onClick={() => navigate("/studio")} className="rounded-full text-foreground"><ArrowLeft />{label("back")}</Button>
        <span className="hidden h-5 w-px bg-foreground/10 sm:block" />
        <span className="hidden truncate text-xs font-light text-muted-foreground sm:block">{c.title}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="secondary" onClick={() => setLibraryOpen(true)} className="shrink-0 hover:translate-y-0 lg:hidden"><Library />{label("explore")}</Button>
        {/* Notificaciones y ajustes, igual que en el dashboard */}
        <NotificationsBell />
        <QuickSettings />
      </div>
    </header>
    <main className="relative z-10 grid flex-1 gap-5 px-4 pb-5 md:px-6 lg:min-h-0 lg:grid-cols-[300px_minmax(0,1fr)_300px] xl:grid-cols-[340px_minmax(0,1fr)_330px]">
      <aside className="studio-component-panel hidden min-h-0 overflow-hidden rounded-lg bg-card/95 lg:block"><ComponentLibrary {...libraryProps} /></aside>
      <ComponentPreview key={c.slug} component={c} format={c.preview_video_url_169 ? format : "9:16"} onFormat={setFormat} />
      <aside className="studio-component-panel relative min-w-0 rounded-lg bg-card/95 lg:min-h-0 lg:overflow-hidden">
      <div ref={detailsRef} onScroll={checkDetailsMore} className="scrollbar-hide space-y-6 p-5 lg:h-full lg:overflow-y-auto xl:p-6">
        <div>
          <span className="text-xs font-light text-muted-foreground">{label(componentKindLabel(c))}</span>
          <h1 className="mt-3 break-words text-2xl font-normal leading-snug text-foreground">{c.title}</h1>
          <p className="mt-3 whitespace-pre-line text-sm font-light leading-6 text-muted-foreground">{c.description}</p>
        </div>
        <div className="space-y-2.5">
          <Button size="lg" onClick={copyPrompt} disabled={!!busy} className="h-11 w-full rounded-full hover:translate-y-0 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {busy === "copy" ? <Loader2 className="animate-spin" /> : copied ? <Check /> : <Copy />}{busy === "copy" ? label("loading") : copied ? label("copied") : label("copyPrompt")}
          </Button>
          <p className="text-xs font-light leading-5 text-muted-foreground">{label("promptNote")}</p>
          <Button variant="ghost" onClick={download} disabled={!!busy} className="w-full rounded-full text-muted-foreground hover:translate-y-0 hover:text-foreground">
            {busy === "download" ? <Loader2 className="animate-spin" /> : <Download />}{busy === "download" ? label("loading") : label("download")}
          </Button>
        </div>
        <section className="border-t border-solid border-foreground/10 pt-5">
          <h2 className="text-sm font-normal text-foreground">{label("compatible")}</h2>
          <p className="mt-2 text-xs font-light leading-5 text-muted-foreground">{label("compatibleText")}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3">
            {AI_TOOLS.map(a => <span key={a.name} className="flex items-center gap-2 text-xs font-light text-foreground"><img src={a.logo} alt="" className="h-4 w-4 shrink-0 object-contain" />{a.name}</span>)}
          </div>
        </section>
        <section className="border-t border-solid border-foreground/10 pt-5">
          <h2 className="mb-4 text-sm font-normal text-foreground">{label("howTo")}</h2>
          <ol className="space-y-3 text-xs font-light leading-5 text-muted-foreground">
            {steps.map((s, i) => <li key={i} className="flex gap-3"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] text-foreground">{i + 1}</span><span>{s}</span></li>)}
          </ol>
        </section>
        {c.customize.length > 0 && <section className="border-t border-solid border-foreground/10 pt-5">
          <h2 className="mb-3 text-sm font-normal text-foreground">{label("customize")}</h2>
          <ul className="space-y-3 text-xs font-light leading-5 text-muted-foreground">
            {c.customize.map((s, i) => <li key={i} className="flex gap-3"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-foreground/40" /><span>{s}</span></li>)}
          </ul>
        </section>}
      </div>
        <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 rounded-b-lg bg-gradient-to-t from-card/90 to-transparent transition-opacity duration-300 lg:block ${detailsMore ? "opacity-100" : "opacity-0"}`} />
      </aside>
    </main>
    <Sheet open={libraryOpen} onOpenChange={setLibraryOpen}>
      <SheetContent side="left" aria-describedby={undefined} className={`${isDark ? "dark" : ""} flex w-[90%] max-w-sm flex-col bg-card p-0 pt-10 text-foreground`}>
        <SheetTitle className="sr-only font-normal">{label("library")}</SheetTitle>
        <ComponentLibrary {...libraryProps} />
      </SheetContent>
    </Sheet>
  </div>;
}
