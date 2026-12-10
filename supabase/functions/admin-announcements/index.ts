import { corsHeaders as baseCors } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

const cors = { ...baseCors, "Access-Control-Allow-Headers": `${baseCors["Access-Control-Allow-Headers"]}, x-admin-token` };
const enc = new TextEncoder();
async function verifyToken(token: string | null, secret: string) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload)));
  let s = ""; for (const b of bytes) s += String.fromCharCode(b);
  const expected = btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (expected !== sig) return false;
  try { return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).exp > Date.now(); } catch { return false; }
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const link = z.string().trim().max(2000).refine((v) => v.startsWith("https://") || (v.startsWith("/") && !v.startsWith("//")), "link_url debe empezar con https:// o /");
const nullable = <T extends z.ZodTypeAny>(t: T) => z.union([t, z.literal(""), z.null()]).optional().transform((v) => (v === "" || v == null ? null : v));
const Announcement = z.object({
  id: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1).max(120),
  body: z.string().max(1200).optional().nullable().transform((v) => v ?? ""),
  image_url: nullable(z.string().max(4000)),
  link_url: nullable(link),
  link_label: nullable(z.string().trim().max(60)),
  featured: z.boolean().optional().default(false),
  audience: z.enum(["all", "current"]).optional().default("all"),
  lang: nullable(z.enum(["es", "en", "pt", "fr"])),
  published_at: nullable(z.string().datetime({ offset: true })),
  expires_at: nullable(z.string().datetime({ offset: true })),
});
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (!(await verifyToken(req.headers.get("x-admin-token"), Deno.env.get("ADMIN_PASSWORD")!))) return json({ error: "Unauthorized" }, 401);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => ({}));
    const action = body.action ?? "list";

    if (action === "list") {
      const { data, error } = await db.from("announcements").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return json({ announcements: data ?? [] });
    }
    if (action === "save") {
      const parsed = Announcement.safeParse(body.announcement);
      if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
      const { id, ...row } = parsed.data;
      const q = id ? db.from("announcements").update(row).eq("id", id) : db.from("announcements").insert(row);
      const { data, error } = await q.select().single();
      if (error) throw error;
      return json({ announcement: data });
    }
    if (action === "delete") {
      const id = z.string().uuid().safeParse(body.id);
      if (!id.success) return json({ error: "id inválido" }, 400);
      const { error } = await db.from("announcements").delete().eq("id", id.data);
      if (error) throw error;
      return json({ ok: true });
    }
    if (action === "upload") {
      const p = z.object({ filename: z.string().max(200), contentType: z.string(), base64: z.string().min(1) }).safeParse(body);
      if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
      const ext = TYPES[p.data.contentType];
      if (!ext) return json({ error: "Solo png, jpg, webp o gif" }, 400);
      const raw = p.data.base64.replace(/^data:[^,]+,/, "");
      const bin = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
      if (bin.byteLength > 5 * 1024 * 1024) return json({ error: "Máximo 5 MB" }, 400);
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await db.storage.from("announcements").upload(path, bin, { contentType: p.data.contentType });
      if (error) throw error;
      // El espacio de trabajo no permite buckets públicos: enlace firmado de larga duración (10 años).
      const { data: signed, error: sErr } = await db.storage.from("announcements").createSignedUrl(path, 60 * 60 * 24 * 3650);
      if (sErr) throw sErr;
      return json({ url: signed.signedUrl });
    }
    if (action === "search_users") {
      const q = z.string().trim().min(2).max(80).safeParse(body.query);
      if (!q.success) return json({ users: [] });
      const term = `%${q.data.replace(/[%_,()]/g, "")}%`;
      const { data, error } = await db.from("profiles").select("user_id, display_name, username, contact_email, avatar_url")
        .or(`display_name.ilike.${term},username.ilike.${term},contact_email.ilike.${term}`).limit(15);
      if (error) throw error;
      return json({ users: data ?? [] });
    }
    if (action === "send_direct") {
      const p = z.object({ user_ids: z.array(z.string().uuid()).min(1).max(200), title: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(1200) }).safeParse(body);
      if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
      const rows = p.data.user_ids.map((id) => ({ recipient_id: id, title: p.data.title, body: p.data.body, sender_id: null }));
      const { error } = await db.from("notifications").insert(rows);
      if (error) throw error;
      return json({ ok: true });
    }
    if (action === "list_direct") {
      const { data, error } = await db.from("notifications").select("id, title, body, read, created_at, recipient_id").is("sender_id", null).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      const ids = [...new Set((data ?? []).map((n) => n.recipient_id))];
      const { data: profs } = ids.length ? await db.from("profiles").select("user_id, display_name, username").in("user_id", ids) : { data: [] };
      const by = new Map((profs ?? []).map((x) => [x.user_id, x]));
      return json({ messages: (data ?? []).map((n) => ({ ...n, recipient_name: by.get(n.recipient_id)?.display_name ?? by.get(n.recipient_id)?.username ?? null })) });
    }
    return json({ error: "Acción desconocida" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
