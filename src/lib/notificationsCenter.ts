/*
  Centro de notificaciones: une los anuncios globales (los publica el admin) con las
  notificaciones personales de cada usuario. Lo usan la campana del header y la tarjeta
  "Notificaciones" del inicio, que abren el mismo panel.

  Backend esperado (lo crea Lovable):
  - public.announcements: id, title, body, image_url, link_url, link_label, featured,
    lang (es/en/pt/fr o null = todos), published_at, expires_at, created_at.
  - public.announcement_reads: user_id, announcement_id, read_at.
  Si esas tablas todavía no existen, el panel funciona solo con las notificaciones personales
  y recuerda en este navegador qué anuncios ya se vieron.
*/
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Avisa que cambió el número de no leídas (campana e inicio se actualizan). */
export const NOTIFS_CHANGED = "miiles:notificaciones";
/** Pide abrir el panel de la campana desde cualquier parte (por ejemplo, la tarjeta del inicio). */
export const OPEN_NOTIFS = "miiles:abrir-notificaciones";

export type CenterItem = {
  id: string;
  kind: "announcement" | "notification";
  title: string;
  body: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
  linkLabel?: string | null;
  featured?: boolean;
  read: boolean;
  date: string;
};

type AnnouncementRow = {
  id: string; title: string; body: string | null; image_url: string | null; link_url: string | null;
  link_label: string | null; featured: boolean | null; lang: string | null; published_at: string;
};
type NotificationRow = { id: string; title: string; body: string; read: boolean; created_at: string };

// Respaldo local mientras no exista announcement_reads
const LOCAL_KEY = "miiles-anuncios-vistos";
const localRead = (): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]")); } catch { return new Set(); }
};
const saveLocalRead = (ids: Set<string>) => {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify([...ids].slice(-300))); } catch { /* sin espacio */ }
};

export function useNotificationsCenter(userId: string | undefined, lang: string) {
  const [items, setItems] = useState<CenterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [readsInDb, setReadsInDb] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const now = new Date().toISOString();
    const shortLang = lang.slice(0, 2);
    const db = supabase as unknown as { from: (t: string) => any };
    const [notifRes, annRes, readsRes] = await Promise.all([
      supabase.from("notifications").select("id, title, body, read, created_at").eq("recipient_id", userId)
        .order("created_at", { ascending: false }).limit(30),
      db.from("announcements").select("id, title, body, image_url, link_url, link_label, featured, lang, published_at, expires_at")
        .lte("published_at", now).order("published_at", { ascending: false }).limit(20),
      db.from("announcement_reads").select("announcement_id").eq("user_id", userId),
    ]);
    const dbReads = !readsRes.error;
    setReadsInDb(dbReads);
    const read = dbReads ? new Set<string>((readsRes.data ?? []).map((r: { announcement_id: string }) => r.announcement_id)) : localRead();

    const anuncios: CenterItem[] = annRes.error ? [] : ((annRes.data ?? []) as (AnnouncementRow & { expires_at: string | null })[])
      .filter((a) => (!a.expires_at || a.expires_at > now) && (!a.lang || a.lang === shortLang))
      .map((a) => ({
        id: a.id, kind: "announcement", title: a.title, body: a.body ?? "", imageUrl: a.image_url, linkUrl: a.link_url,
        linkLabel: a.link_label, featured: !!a.featured, read: read.has(a.id), date: a.published_at,
      }));
    const personales: CenterItem[] = ((notifRes.data ?? []) as NotificationRow[]).map((n) => ({
      id: n.id, kind: "notification", title: n.title, body: n.body, read: n.read, date: n.created_at,
    }));
    setItems([...anuncios, ...personales].sort((a, b) => b.date.localeCompare(a.date)));
    setLoading(false);
  }, [userId, lang]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const on = () => void load();
    window.addEventListener(NOTIFS_CHANGED, on);
    window.addEventListener("focus", on);
    return () => { window.removeEventListener(NOTIFS_CHANGED, on); window.removeEventListener("focus", on); };
  }, [load]);

  const markRead = useCallback(async (list: CenterItem[]) => {
    const pending = list.filter((i) => !i.read);
    if (!userId || !pending.length) return;
    const ids = new Set(pending.map((i) => i.id));
    setItems((prev) => prev.map((i) => (ids.has(i.id) ? { ...i, read: true } : i)));
    const anuncios = pending.filter((i) => i.kind === "announcement").map((i) => i.id);
    const personales = pending.filter((i) => i.kind === "notification").map((i) => i.id);
    if (anuncios.length) {
      if (readsInDb) {
        await (supabase as unknown as { from: (t: string) => any }).from("announcement_reads")
          .upsert(anuncios.map((id) => ({ user_id: userId, announcement_id: id })), { onConflict: "user_id,announcement_id" });
      } else {
        const local = localRead(); anuncios.forEach((id) => local.add(id)); saveLocalRead(local);
      }
    }
    if (personales.length) await supabase.from("notifications").update({ read: true }).in("id", personales);
    window.dispatchEvent(new Event(NOTIFS_CHANGED));
  }, [userId, readsInDb]);

  const unread = useMemo(() => items.filter((i) => !i.read).length, [items]);
  return { items, loading, unread, reload: load, markRead };
}

/** "hace 1 día", "about 1 month ago"… en el idioma del usuario. */
export function relativeDate(iso: string, lang: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.345, "week"], [12, "month"], [Infinity, "year"]];
  let value = diff;
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return rtf.format(Math.round(value), unit);
    value /= size;
  }
  return "";
}
