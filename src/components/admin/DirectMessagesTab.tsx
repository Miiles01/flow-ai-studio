import { useEffect, useState } from "react";
import { adminFetch } from "@/hooks/useAdminAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Search, Send, UserRound, X } from "lucide-react";

type U = { user_id: string; display_name: string | null; username: string | null; contact_email: string | null };
type Sent = { id: string; title: string; body: string; read: boolean; created_at: string; recipient_name: string | null };
const name = (u: U) => u.display_name || (u.username ? `@${u.username}` : u.user_id.slice(0, 8));

export default function DirectMessagesTab() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<U[]>([]);
  const [picked, setPicked] = useState<U[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<Sent[]>([]);
  const field = "border-white/10 bg-white/5 text-white placeholder:text-white/30";

  const loadSent = async () => {
    const { data } = await adminFetch("admin-announcements", { action: "list_direct" });
    setSent(data?.messages ?? []);
  };
  useEffect(() => { void loadSent(); }, []);
  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const { data } = await adminFetch("admin-announcements", { action: "search_users", query: q });
      setResults(data?.users ?? []);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const send = async () => {
    if (!picked.length || !title.trim() || !body.trim()) { toast.error("Elige a quién y escribe título y mensaje"); return; }
    setSending(true);
    const { data, error } = await adminFetch("admin-announcements", { action: "send_direct", user_ids: picked.map((p) => p.user_id), title, body });
    setSending(false);
    if (error || data?.error) { toast.error("No se pudo enviar"); return; }
    toast.success("Mensaje enviado");
    setPicked([]); setTitle(""); setBody(""); void loadSent();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-normal"><UserRound className="h-4 w-4" /> Mensajes individuales</h2>
          <p className="text-xs font-light text-white/50">Solo lo ve la persona que elijas, en su campana.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por nombre, usuario o correo de contacto" className={`pl-9 ${field}`} />
          {results.length > 0 && (
            <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#1C1C1E] p-1">
              {results.map((u) => (
                <li key={u.user_id}>
                  <button type="button" onClick={() => { if (!picked.some((p) => p.user_id === u.user_id)) setPicked([...picked, u]); setQ(""); }}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10">
                    {name(u)} <span className="text-xs font-light text-white/40">{u.username ? `@${u.username}` : ""} {u.contact_email ?? ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {picked.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {picked.map((u) => (
              <span key={u.user_id} className="flex items-center gap-1 rounded-full bg-white/10 py-1 pl-3 pr-1 text-xs">
                {name(u)}
                <button type="button" aria-label={`Quitar a ${name(u)}`} onClick={() => setPicked(picked.filter((p) => p.user_id !== u.user_id))} className="rounded-full p-1 hover:bg-white/10"><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        )}
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" maxLength={120} className={field} />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Mensaje" rows={5} maxLength={1200} className={`w-full resize-y rounded-md border px-3 py-2 text-sm font-light outline-none ${field}`} />
        <Button onClick={() => void send()} disabled={sending} className="gap-1.5 rounded-full bg-white text-black hover:bg-white/90">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Enviar
        </Button>
      </section>
      <section className="space-y-3">
        <h3 className="text-base font-normal">Enviados recientemente</h3>
        {!sent.length ? (
          <p className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm font-light text-white/40">Todavía no has enviado mensajes individuales.</p>
        ) : (
          <ul className="space-y-2">
            {sent.map((m) => (
              <li key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-light text-white/45">
                  <span>Para {m.recipient_name ?? "usuario"}</span>
                  <span>{m.read ? "Leído" : "Sin leer"} · {new Date(m.created_at).toLocaleDateString("es")}</span>
                </div>
                <p className="mt-1 text-sm">{m.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs font-light text-white/55">{m.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
