import { useEffect, useRef, useState } from "react";
import { adminFetch } from "@/hooks/useAdminAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { ImagePlus, Loader2, Megaphone, Plus, Trash2, X } from "lucide-react";
import { NotificationsPanel } from "@/components/notifications/NotificationsPanel";
import type { CenterItem } from "@/lib/notificationsCenter";

/*
  Anuncios del centro de notificaciones (los ven todos los usuarios en la campana).
  Habla con la Edge Function "admin-announcements" (la crea Lovable), con estas acciones:
    { action: "list" }                                   -> { announcements: Announcement[] }
    { action: "save", announcement }                      -> { announcement }   (crea si no trae id)
    { action: "delete", id }                              -> { ok: true }
    { action: "upload", filename, contentType, base64 }   -> { url }            (bucket "announcements")
*/

export type Announcement = {
  id?: string;
  title: string;
  body: string;
  image_url: string | null;
  link_url: string | null;
  link_label: string | null;
  featured: boolean;
  audience: "all" | "current";
  lang: string | null;
  published_at: string | null;
  expires_at: string | null;
  created_at?: string;
};

const EMPTY: Announcement = { title: "", body: "", image_url: null, link_url: null, link_label: null, featured: false, audience: "all", lang: null, published_at: null, expires_at: null };
const LANGS = [{ v: "", l: "Todos los idiomas" }, { v: "es", l: "Español" }, { v: "en", l: "English" }, { v: "pt", l: "Português" }, { v: "fr", l: "Français" }];

// datetime-local <-> ISO
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

const status = (a: Announcement) => {
  const now = new Date().toISOString();
  if (!a.published_at) return { label: "Borrador", cls: "bg-white/10 text-white/70" };
  if (a.expires_at && a.expires_at <= now) return { label: "Vencido", cls: "bg-white/5 text-white/40" };
  if (a.published_at > now) return { label: "Programado", cls: "bg-amber-400/15 text-amber-200" };
  return { label: "Publicado", cls: "bg-emerald-400/15 text-emerald-200" };
};

const AUDIENCES = [
  { v: "all" as const, l: "Permanente", d: "Queda en el historial: lo ven todos, también quienes se registren después." },
  { v: "current" as const, l: "Solo usuarios actuales", d: "Llega a quienes ya tienen cuenta al publicarse. Los nuevos no lo verán." },
];

export default function AnnouncementsTab() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await adminFetch("admin-announcements", { action: "list" });
    setLoading(false);
    if (error || data?.error) { toast.error(data?.error ?? error?.message ?? "No se pudieron cargar los anuncios"); return; }
    setItems(data.announcements ?? []);
  };
  useEffect(() => { void load(); }, []);

  const set = <K extends keyof Announcement>(k: K, v: Announcement[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  const save = async (publish?: boolean) => {
    if (!draft) return;
    if (!draft.title.trim()) { toast.error("Ponle un título"); return; }
    const announcement = { ...draft, title: draft.title.trim(), published_at: publish === undefined ? draft.published_at : publish ? draft.published_at ?? new Date().toISOString() : null };
    setSaving(true);
    const { data, error } = await adminFetch("admin-announcements", { action: "save", announcement });
    setSaving(false);
    if (error || data?.error) { toast.error(data?.error ?? error?.message ?? "No se pudo guardar"); return; }
    toast.success(publish === true ? "Anuncio publicado" : publish === false ? "Anuncio despublicado" : "Cambios guardados");
    setDraft(data.announcement ?? announcement);
    void load();
  };

  const remove = async (a: Announcement) => {
    if (!a.id || !window.confirm(`¿Borrar «${a.title}»? Esta acción no se puede deshacer.`)) return;
    const { data, error } = await adminFetch("admin-announcements", { action: "delete", id: a.id });
    if (error || data?.error) { toast.error(data?.error ?? error?.message ?? "No se pudo borrar"); return; }
    toast.success("Anuncio borrado");
    if (draft?.id === a.id) setDraft(null);
    void load();
  };

  const upload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) { toast.error("La imagen pesa más de 5 MB"); return; }
    setUploading(true);
    const base64 = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.onerror = rej; r.readAsDataURL(file); });
    const { data, error } = await adminFetch("admin-announcements", { action: "upload", filename: file.name, contentType: file.type, base64 });
    setUploading(false);
    if (error || data?.error || !data?.url) { toast.error(data?.error ?? error?.message ?? "No se pudo subir la imagen"); return; }
    set("image_url", data.url);
  };

  const preview: CenterItem[] = draft ? [{
    id: draft.id ?? "preview", kind: "announcement", title: draft.title || "Título del anuncio", body: draft.body, imageUrl: draft.image_url,
    linkUrl: draft.link_url, linkLabel: draft.link_label, featured: draft.featured, read: false, date: draft.published_at ?? new Date().toISOString(),
  }, {
    id: "ejemplo", kind: "notification", title: "Así se ve una notificación normal debajo", body: "Los demás anuncios y avisos aparecen en esta lista.", read: true,
    date: new Date(Date.now() - 86400000 * 9).toISOString(),
  }] : [];

  const field = "border-white/10 bg-white/5 text-white placeholder:text-white/30";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Lista */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-normal"><Megaphone className="h-4 w-4" /> Mensajes para todos</h2>
            <p className="text-xs font-light text-white/50">Permanentes o solo para los usuarios actuales. Aparecen en la campana.</p>
          </div>
          <Button size="sm" onClick={() => setDraft({ ...EMPTY })} className="gap-1.5 rounded-full bg-white text-black hover:bg-white/90"><Plus className="h-4 w-4" /> Nuevo</Button>
        </div>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>
        ) : !items.length ? (
          <p className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm font-light text-white/40">Todavía no hay anuncios.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((a) => {
              const st = status(a);
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setDraft({ ...a })} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${draft?.id === a.id ? "border-white/30 bg-white/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                    {a.image_url ? <img src={a.image_url} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-white/5"><Megaphone className="h-4 w-4 text-white/30" /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{a.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-light text-white/45">
                        <span className={`rounded-full px-2 py-0.5 ${st.cls}`}>{st.label}</span>
                        {a.featured && <span className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">Destacado</span>}
                        <span className="rounded-full bg-white/5 px-2 py-0.5">{a.audience === "current" ? "Solo actuales" : "Permanente"}</span>
                        <span>{a.lang ? a.lang.toUpperCase() : "Todos"}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Editor + vista previa */}
      {draft ? (
        <section className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-normal">{draft.id ? "Editar anuncio" : "Nuevo anuncio"}</h3>
            <button type="button" onClick={() => setDraft(null)} className="rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white" aria-label="Cerrar"><X className="h-4 w-4" /></button>
          </div>

          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="A quién llega">
              {AUDIENCES.map((o) => (
                <button key={o.v} type="button" role="radio" aria-checked={(draft.audience ?? "all") === o.v} onClick={() => set("audience", o.v)}
                  className={`rounded-2xl border p-3 text-left transition-colors ${(draft.audience ?? "all") === o.v ? "border-white/40 bg-white/10" : "border-white/10 hover:bg-white/5"}`}>
                  <span className="block text-sm">{o.l}</span>
                  <span className="mt-1 block text-[11px] font-light leading-snug text-white/50">{o.d}</span>
                </button>
              ))}
            </div>
            <Input value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="Título (ej. Presentamos los nuevos portafolios)" className={field} maxLength={120} />
            <textarea value={draft.body} onChange={(e) => set("body", e.target.value)} placeholder="Texto del anuncio" rows={4} maxLength={1200} className={`w-full resize-y rounded-md border px-3 py-2 text-sm font-light outline-none focus-visible:ring-1 focus-visible:ring-white/30 ${field}`} />

            <div className="flex items-center gap-3">
              {draft.image_url ? (
                <div className="relative">
                  <img src={draft.image_url} alt="" className="h-20 w-32 rounded-xl object-cover" />
                  <button type="button" onClick={() => set("image_url", null)} className="absolute -right-2 -top-2 rounded-full bg-black p-1 text-white/80 hover:text-white" aria-label="Quitar imagen"><X className="h-3 w-3" /></button>
                </div>
              ) : null}
              <Button type="button" variant="ghost" disabled={uploading} onClick={() => fileRef.current?.click()} className="gap-1.5 rounded-full border border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {draft.image_url ? "Cambiar imagen" : "Subir imagen"}
              </Button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input value={draft.link_url ?? ""} onChange={(e) => set("link_url", e.target.value || null)} placeholder="Link (https://… o /es/blog/…)" className={field} />
              <Input value={draft.link_label ?? ""} onChange={(e) => set("link_label", e.target.value || null)} placeholder="Texto del link (opcional)" className={field} />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-[11px] font-light text-white/50">Idioma
                <select value={draft.lang ?? ""} onChange={(e) => set("lang", e.target.value || null)} className={`h-10 w-full rounded-md border px-2 text-sm ${field}`}>
                  {LANGS.map((l) => <option key={l.v} value={l.v} className="bg-[#1C1C1E]">{l.l}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-[11px] font-light text-white/50">Publicar el
                <input type="datetime-local" value={toLocal(draft.published_at)} onChange={(e) => set("published_at", fromLocal(e.target.value))} className={`h-10 w-full rounded-md border px-2 text-sm ${field}`} />
              </label>
              <label className="space-y-1 text-[11px] font-light text-white/50">Vence el (opcional)
                <input type="datetime-local" value={toLocal(draft.expires_at)} onChange={(e) => set("expires_at", fromLocal(e.target.value))} className={`h-10 w-full rounded-md border px-2 text-sm ${field}`} />
              </label>
            </div>

            <label className="flex items-center justify-between rounded-2xl border border-white/10 px-4 py-3">
              <span><span className="block text-sm">Destacado</span><span className="block text-[11px] font-light text-white/45">Va arriba, grande y con la imagen ancha.</span></span>
              <Switch checked={draft.featured} onCheckedChange={(v) => set("featured", v)} />
            </label>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-light text-white/50">Vista previa</p>
            <div className="flex justify-center rounded-3xl bg-[#e9e9ec] p-5">
              <NotificationsPanel items={preview} loading={false} isDark={false} lang="es" onRead={() => {}}
                labels={{ title: "Novedades", empty: "Sin notificaciones", markAll: "Marcar todo como leído", readMore: "Leer más", showLess: "Ver menos" }} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <Button onClick={() => void save()} disabled={saving} variant="ghost" className="rounded-full border border-white/10 text-white hover:bg-white/10">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Guardar</Button>
            {draft.published_at ? (
              <Button onClick={() => void save(false)} disabled={saving} variant="ghost" className="rounded-full text-white/70 hover:bg-white/10 hover:text-white">Despublicar</Button>
            ) : (
              <Button onClick={() => void save(true)} disabled={saving} className="rounded-full bg-white text-black hover:bg-white/90">Publicar ahora</Button>
            )}
            {draft.id && <Button onClick={() => void remove(draft)} variant="ghost" className="ml-auto gap-1.5 rounded-full text-red-300 hover:bg-red-500/10 hover:text-red-200"><Trash2 className="h-4 w-4" /> Borrar</Button>}
          </div>
        </section>
      ) : (
        <section className="hidden items-center justify-center rounded-3xl border border-dashed border-white/10 p-10 text-center text-sm font-light text-white/40 lg:flex">
          Elige un anuncio o crea uno nuevo para editarlo y ver cómo se verá.
        </section>
      )}
    </div>
  );
}
