import { useEffect, useState } from "react";
import { adminFetch } from "@/hooks/useAdminAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Inbox, Loader2, MessageSquareWarning, Trash2 } from "lucide-react";

type IssueReport = {
  id: string;
  message: string;
  page_path: string | null;
  status: string;
  created_at: string;
  author_name: string | null;
  author_username: string | null;
};

const STATUS_OPTIONS = [
  { value: "new", label: "Nuevo" },
  { value: "reviewed", label: "Revisado" },
  { value: "resolved", label: "Resuelto" },
  { value: "archived", label: "Archivado" },
];

export default function IssueReportsTab() {
  const [items, setItems] = useState<IssueReport[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await adminFetch("admin-issue-reports", { action: "list" });
    setLoading(false);
    if (error || data?.error) {
      toast.error(data?.error ?? error?.message ?? "No se pudieron cargar los reportes");
      return;
    }
    setItems(data.reports ?? []);
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    const previous = items;
    setItems((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    const { error, data } = await adminFetch("admin-issue-reports", { action: "update_status", id, status });
    if (error || data?.error) {
      setItems(previous);
      toast.error("No se pudo actualizar el reporte");
    }
  };

  const remove = async (id: string) => {
    const { error, data } = await adminFetch("admin-issue-reports", { action: "delete", id });
    if (error || data?.error) {
      toast.error("No se pudo eliminar el reporte");
      return;
    }
    setItems((current) => current.filter((item) => item.id !== id));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <Inbox className="mb-3 h-8 w-8" />
        <p className="text-sm font-light">Aún no hay reportes de problemas.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((report) => (
        <article key={report.id} className="rounded-2xl border bg-card p-5 text-card-foreground">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-base font-normal">
                  <MessageSquareWarning className="h-4 w-4" />
                  {report.author_name || "Usuario"}
                </span>
                {report.author_username && (
                  <span className="text-xs font-light text-muted-foreground">@{report.author_username}</span>
                )}
              </div>
              <p className="max-w-2xl whitespace-pre-wrap text-sm font-light text-muted-foreground">
                {report.message}
              </p>
              <p className="pt-1 text-[11px] font-light text-muted-foreground">
                {report.page_path ? `${report.page_path} · ` : ""}
                {new Date(report.created_at).toLocaleString("es-MX")}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <select
                aria-label="Estado del reporte"
                value={report.status}
                onChange={(event) => updateStatus(report.id, event.target.value)}
                className="rounded-full border bg-muted px-3 py-1.5 text-xs text-foreground outline-none"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <Button
                onClick={() => remove(report.id)}
                variant="ghost"
                size="sm"
                aria-label="Eliminar reporte"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
