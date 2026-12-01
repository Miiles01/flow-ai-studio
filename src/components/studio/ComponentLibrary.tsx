import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Film, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COMPONENT_CATEGORIES, STUDIO_COMPONENTS } from "@/lib/studioComponents";
import { componentKind, filterComponentLibrary } from "@/lib/studioComponentLibrary";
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
  useEffect(() => {
    const container = list.current;
    const selected = container?.querySelector<HTMLElement>('[aria-current="true"]');
    if (container && selected) container.scrollTop = Math.max(0, selected.offsetTop - container.clientHeight / 2 + selected.clientHeight / 2);
  }, [selectedSlug]);
  const filters = [
    ...["all", "animations", "components", "scenes"].map(id => ({ id, name: label(id) })),
    ...COMPONENT_CATEGORIES.filter(c => c.id !== "Escena" && STUDIO_COMPONENTS.some(x => x.category === c.id))
      .map(c => ({ id: c.id, name: c[langOf(i18n.language)] })),
  ];
  return <div className="flex h-full min-h-0 flex-col text-foreground">
    <div className="shrink-0 space-y-4 px-4 pb-4 pt-5">
      <div className="flex items-center justify-between"><h2 className="text-base font-normal text-foreground">{label("library")}</h2><span className="text-xs tabular-nums text-muted-foreground">{items.length} / {STUDIO_COMPONENTS.length}</span></div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input value={query} onChange={e => onQuery(e.target.value)} placeholder={label("search")} aria-label={label("search")} className="h-10 rounded-md bg-muted pl-9 pr-9 text-sm text-foreground focus-visible:ring-1 focus-visible:ring-ring" />
        {query && <Button variant="ghost" size="icon" onClick={() => onQuery("")} aria-label={label("clear")} title={label("clear")} className="absolute right-1 top-1 h-8 w-8"><X /></Button>}
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label={label("library")}>
        {filters.map(f => <Button key={f.id} size="sm" variant="ghost" aria-pressed={filter === f.id} onClick={() => onFilter(f.id)} className={`h-7 rounded-full px-2.5 text-[11px] hover:translate-y-0 ${filter === f.id ? "bg-foreground text-background hover:bg-foreground hover:text-background" : "bg-muted text-muted-foreground hover:text-foreground"}`}>{f.name}</Button>)}
      </div>
    </div>
    <div ref={list} className="panel-scrollbar relative min-h-0 flex-1 overflow-y-auto px-2 pb-3">
      {items.length ? items.map(c => <Button key={c.slug} variant="ghost" onClick={() => onSelect(c.slug)} aria-current={selectedSlug === c.slug ? "true" : undefined} className={`mb-1 h-auto min-h-[78px] w-full justify-start gap-3 whitespace-normal rounded-lg px-2 py-2 text-left hover:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring ${selectedSlug === c.slug ? "bg-accent/10 ring-1 ring-accent/40 hover:bg-accent/15" : "hover:bg-muted"}`}>
        <span className="relative flex h-16 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
          <Film className="absolute h-4 w-4" />
          {c.poster_url && <img src={c.poster_url} alt="" loading="lazy" className="relative h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} />}
        </span>
        <span className="min-w-0 flex-1"><span className="block break-words text-xs font-normal leading-5 text-foreground">{c.title}</span><span className="mt-1 block text-[10px] font-light text-muted-foreground">{label(componentKind(c))}</span></span>
      </Button>) : <div className="py-10 text-center"><p className="text-sm text-muted-foreground">{label("empty")}</p><Button variant="link" onClick={() => { onQuery(""); onFilter("all"); }}>{label("clear")}</Button></div>}
    </div>
  </div>;
}