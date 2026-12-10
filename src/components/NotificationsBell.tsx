import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import dashboardI18n from "@/i18n";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NotificationsPanel } from "@/components/notifications/NotificationsPanel";
import { NOTIFS_CHANGED, OPEN_NOTIFS, useNotificationsCenter } from "@/lib/notificationsCenter";

export { NOTIFS_CHANGED, OPEN_NOTIFS };

const dt = (key: string): string => dashboardI18n.t(key) as string;

/** Campana junto al botón de ajustes: abre el panel de novedades (anuncios + notificaciones). */
export function NotificationsBell() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const lang = dashboardI18n.language || "es";
  const [open, setOpen] = useState(false);
  const { items, loading, unread, reload, markRead } = useNotificationsCenter(user?.id, lang);

  // la tarjeta "Notificaciones" del inicio abre este mismo panel
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(OPEN_NOTIFS, on);
    return () => window.removeEventListener(OPEN_NOTIFS, on);
  }, []);
  useEffect(() => { if (open) void reload(); }, [open, reload]);
  // al abrir, los anuncios visibles cuentan como vistos
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => void markRead(items.filter((i) => i.kind === "announcement")), 1200);
    return () => window.clearTimeout(t);
  }, [open, items, markRead]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={dt("dashboard.text16")}
          aria-label={dt("dashboard.text16")}
          className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 outline-none ${
            isDark ? "border-white/20 bg-white/10 hover:bg-white/20 text-white" : "border-black/10 bg-white hover:bg-gray-50 text-black shadow-sm"
          }`}
        >
          <Bell size={16} strokeWidth={1.5} />
          {unread > 0 && (
            <span className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] ${isDark ? "bg-white text-black" : "bg-black text-white"}`}>
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} collisionPadding={12} className="w-auto border-0 bg-transparent p-0 shadow-none">
        <NotificationsPanel
          items={items}
          loading={loading}
          isDark={isDark}
          lang={lang}
          onRead={(list) => void markRead(list)}
          labels={{
            title: dt("dashboard.notifTitle"),
            empty: dt("dashboard.text23"),
            markAll: dt("dashboard.notifMarkAll"),
            readMore: dt("dashboard.notifReadMore"),
            showLess: dt("dashboard.notifShowLess"),
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
