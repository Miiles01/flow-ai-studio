import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Film, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COMPONENT_CATEGORIES, STUDIO_COMPONENTS } from "@/lib/studioComponents";
import { componentKind, componentKindLabel, filterComponentLibrary } from "@/lib/studioComponentLibrary";
import { langOf } from "@/i18n";

type Props = {
  selectedSlug: string;
  query: string;
  filter: string;
  onQuery: (value: string) => void;
  onFilter: (value: string) => void;
  onSelect: (slug: string) => void;
};

export function ComponentLibrary({ selectedSlug, query, filter, onQuery, onFilter, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const label = (key: string) => t(`studioComponent.${key}`);
  const items = useMemo(() => filterComponentLibrary(STUDIO_COMPONENTS, query, filter), [query, filter]);
  const list = useRef<HTMLDivElement>(null);
  const [listMore, setListMore] = useState(false);
  const checkListMore = () => { const el = list.current; if (el) setListMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4); };
  useEffect(() => { checkListMore(); const el = list.current; if (!el || typeof ResizeObserver === "undefined") return; const ro = new ResizeObserver(checkListMore); ro.observe(el); return () => ro.disconnect(); }, [items]);
  useEffect(() => {
    const container = list.current;
    const selected = container?.querySelector<HTMLElement>('[aria-current="true"]');
    if (container && selected) container.scrollTop = Math.max(0, selected.offsetTop - container.clientHeight / 2 + selected.clientHeight / 2);
  }, [selectedSlug]);
  const sections = useMemo(() => COMPONENT_CATEGORIES
    .map(cat => ({ id: cat.id, name: cat[langOf(i18n.language)], items: items.filter(x => x.category === cat.id) }))
    .filter(sec => sec.items.length), [items, i18n.language]);
  const allSections = COMPONENT_CATEGORIES.filter(cat => STUDIO_COMPONENTS.some(x => x.category === cat.id));
  const [active, setActive] = useState(sections[0]?.id);
  const pills = useRef<HTMLDivElement>(null);
  const onScroll = () => {
    const container = list.current;
    if (!container) return;
    let current = sections[0]?.id;
    container.querySelectorAll<HTMLElement>("[data-section]").forEach(el => { if (el.offsetTop - container.offsetTop <= container.scrollTop + 24) current = el.dataset.section; });
    setActive(current);
  };
  useEffect(() => {
    pills.current?.querySelector<HTMLElement>(`[data-pill="${active}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);
  const jump = (id: string) => {
    const container = list.current;
    const el = container?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    if (container && el) container.scrollTo({ top: el.offsetTop - container.offsetTop, behavior: "smooth" });
    setActive(id);
  };
  return <div className="flex h-full min-h-0 flex-col text-foreground">
    <div className="shrink-0 space-y-4 border-b border-solid border-foreground/10 px-4 pb-4 pt-5">
      <div className="flex items-baseline gap-2.5"><h2 className="text-3xl font-normal leading-none text-foreground" style={{ fontFamily: "'WelthCatritz', serif" }}>{label("library")}</h2></div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input value={query} onChange={e => onQuery(e.target.value)} placeholder={label("search")} aria-label={label("search")} className="h-10 rounded-md bg-muted pl-9 pr-9 text-sm text-foreground focus-visible:ring-1 focus-visible:ring-ring" />
        {query && <Button variant="ghost" size="icon" onClick={() => onQuery("")} aria-label={label("clear")} title={label("clear")} className="absolute right-1 top-1 h-8 w-8"><X /></Button>}
      </div>
      <div ref={pills} className="scrollbar-hide -mx-4 flex gap-1.5 overflow-x-auto px-4" aria-label={label("library")}>
        {allSections.map(cat => { const has = sections.some(x => x.id === cat.id); return <Button key={cat.id} data-pill={cat.id} size="sm" variant="ghost" disabled={!has} aria-pressed={active === cat.id} onClick={() => jump(cat.id)} className={`h-8 shrink-0 rounded-full border px-3.5 text-xs hover:translate-y-0 ${active === cat.id ? "border-foreground bg-transparent text-foreground hover:bg-transparent" : "border-border bg-transparent text-muted-foreground hover:text-foreground"}`}>{cat[langOf(i18n.language)]}</Button>; })}
      </div>
    </div>
    <div className="relative min-h-0 flex-1">
    <div ref={list} onScroll={() => { onScroll(); checkListMore(); }} className="scrollbar-hide relative h-full overflow-y-auto px-2 pb-6">
      {items.length ? sections.map(sec => <section key={sec.id} data-section={sec.id} className="pb-5">
      <h3 className="px-2 pb-3 pt-1 text-xs font-normal text-muted-foreground">{sec.name}</h3>
      <div className="grid grid-cols-2 gap-2.5 px-1">{sec.items.map(c => <button key={c.slug} type="button" onClick={() => onSelect(c.slug)} aria-current={selectedSlug === c.slug ? "true" : undefined} className={`group rounded-[18px] border p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedSlug === c.slug ? "border-foreground/70 bg-muted" : "border-border hover:bg-muted/60"}`}>
        <span className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
          <Film className="absolute h-5 w-5" />
          {c.poster_url && <img src={c.poster_url} alt="" loading="lazy" className="relative h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" onError={e => { e.currentTarget.hidden = true; }} />}
        </span>
        <span className="block px-1 pt-2 text-sm font-normal leading-tight text-foreground line-clamp-2">{c.title}</span>
        <span className="block px-1 pb-0.5 pt-0.5 text-[11px] font-light text-muted-foreground">{label(componentKindLabel(c))}</span>
      </button>)}</div></section>) : <div className="py-10 text-center"><p className="text-sm text-muted-foreground">{label("empty")}</p><Button variant="link" onClick={() => { onQuery(""); onFilter("all"); }}>{label("clear")}</Button></div>}
    </div>
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 rounded-b-lg bg-gradient-to-t from-card/90 to-transparent transition-opacity duration-300 ${listMore ? "opacity-100" : "opacity-0"}`} />
    </div>
  </div>;
}