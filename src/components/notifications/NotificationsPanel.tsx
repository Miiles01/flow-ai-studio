import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BellOff } from "lucide-react";
import type { CenterItem } from "@/lib/notificationsCenter";
import { relativeDate } from "@/lib/notificationsCenter";

type Props = {
  items: CenterItem[];
  loading: boolean;
  isDark: boolean;
  lang: string;
  labels: { title: string; empty: string; markAll: string; readMore: string; showLess: string };
  onRead: (items: CenterItem[]) => void;
};

/** Panel de novedades: el anuncio destacado arriba y la lista abajo, al estilo editorial. */
export function NotificationsPanel({ items, loading, isDark, lang, labels, onRead }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const check = () => { const el = scroller.current; if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4); };
  useEffect(check, [items, expanded]);

  const featured = items.find((i) => i.kind === "announcement" && i.featured);
  const rest = items.filter((i) => i !== featured);
  const unread = items.filter((i) => !i.read);

  const c = isDark
    ? { panel: "bg-[#161618] border-white/10 text-white", soft: "bg-white/[0.06]", muted: "text-white/55", faint: "text-white/40", hover: "hover:bg-white/[0.04]", line: "border-white/10", fade: "from-[#161618]", dot: "bg-white" }
    : { panel: "bg-white border-black/[0.06] text-[#111]", soft: "bg-[#f5f5f4]", muted: "text-black/55", faint: "text-black/40", hover: "hover:bg-black/[0.025]", line: "border-black/[0.06]", fade: "from-white", dot: "bg-miiles-blue" };

  const open = (item: CenterItem) => {
    onRead([item]);
    if (item.linkUrl) { window.open(item.linkUrl, item.linkUrl.startsWith("/") ? "_self" : "_blank", "noopener"); return; }
    setExpanded((cur) => (cur === item.id ? null : item.id));
  };

  const Body = ({ item, clamp }: { item: CenterItem; clamp: string }) => {
    const isOpen = expanded === item.id;
    return item.body ? <p className={`mt-2 whitespace-pre-line font-light leading-relaxed ${c.muted} ${isOpen ? "" : clamp}`}>{item.body}</p> : null;
  };

  return (
    <div className={`relative flex max-h-[min(78vh,720px)] w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-[28px] border ${c.panel} shadow-[0_24px_70px_rgba(0,0,0,0.14)]`}>
      <div className={`flex shrink-0 items-center justify-between px-6 pb-3 pt-5`}>
        <h3 className="text-[15px] font-medium">{labels.title}</h3>
        {unread.length > 0 && (
          <button type="button" onClick={() => onRead(unread)} className={`text-[12px] font-light transition-colors ${c.muted} hover:opacity-100 hover:underline`}>
            {labels.markAll}
          </button>
        )}
      </div>

      <div ref={scroller} onScroll={check} className="scrollbar-hide min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {!items.length ? (
          <div className={`flex flex-col items-center gap-3 px-6 py-14 text-center ${c.faint}`}>
            <BellOff size={22} strokeWidth={1.5} />
            <p className="text-[13px] font-light">{loading ? "…" : labels.empty}</p>
          </div>
        ) : (
          <>
            {featured && (
              <button type="button" onClick={() => open(featured)} className={`group block w-full rounded-[22px] p-4 text-left transition-colors ${c.soft}`}>
                <div className="flex items-start gap-2 px-1">
                  <h4 className="text-[18px] font-medium leading-snug">{featured.title}</h4>
                  <ArrowRight size={18} className="mt-1 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                  {!featured.read && <span className={`ml-auto mt-2 h-2 w-2 shrink-0 rounded-full ${c.dot}`} />}
                </div>
                <div className="px-1 text-[14px]"><Body item={featured} clamp="line-clamp-3" /></div>
                {featured.imageUrl && (
                  <div className="mt-4 overflow-hidden rounded-[16px]">
                    <img src={featured.imageUrl} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                  </div>
                )}
                <p className={`mt-3 px-1 text-[12px] font-light ${c.faint}`}>{relativeDate(featured.date, lang)}</p>
              </button>
            )}

            <ul className="mt-1">
              {rest.map((item, i) => (
                <li key={item.id} className={i === 0 && !featured ? "" : `border-t ${c.line} mx-3`}>
                  <button type="button" onClick={() => open(item)} className={`group -mx-3 flex w-[calc(100%+1.5rem)] items-start gap-4 rounded-[18px] px-3 py-4 text-left transition-colors ${c.hover}`}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <h4 className={`text-[14px] leading-snug ${item.read ? "font-normal" : "font-medium"}`}>{item.title}</h4>
                        {item.linkUrl && <ArrowUpRight size={14} className={`mt-0.5 shrink-0 ${c.faint}`} />}
                        {!item.read && <span className={`ml-auto mt-1.5 h-2 w-2 shrink-0 rounded-full ${c.dot}`} />}
                      </div>
                      <div className="text-[13px]"><Body item={item} clamp="line-clamp-2" /></div>
                      {item.body && !item.linkUrl && item.body.length > 90 && (
                        <span className={`mt-1 inline-block text-[12px] font-light underline-offset-2 group-hover:underline ${c.muted}`}>
                          {expanded === item.id ? labels.showLess : labels.readMore}
                        </span>
                      )}
                      <p className={`mt-2 text-[12px] font-light ${c.faint}`}>{relativeDate(item.date, lang)}</p>
                    </div>
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt="" loading="lazy" className="mt-0.5 aspect-[4/3] w-24 shrink-0 rounded-[14px] object-cover sm:w-28" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t ${c.fade} to-transparent transition-opacity duration-300 ${more ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
