import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import LandingNavbar from "@/components/LandingNavbar";
import LandingFooter from "@/components/LandingFooter";
import { useHeadTags } from "@/hooks/useHeadTags";
import { usePageSeo } from "@/hooks/usePageSeo";
import { langOf } from "@/i18n";
import grupos from "@/data/animaciones-publicas.json";

/*
  Páginas públicas de la biblioteca de animaciones (solo español): /es/animaciones y /es/animaciones/<grupo>.
  Peso: la página se carga aparte (lazy en App.tsx), solo se descargan los pósters visibles y el video
  se baja únicamente cuando alguien le da play. Los datos salen de src/data/animaciones-publicas.json.
*/

type Texto = { slug: string; h1: string; metaTitle: string; metaDescription: string; intro: string };
type Item = { s: string; t: string; d: string; p: string; v: string; h?: number; en: { t: string; d: string } };
type Grupo = Texto & { items: Item[]; en: Texto };
type Idioma = "es" | "en";
const GRUPOS = (grupos as { grupos: Grupo[] }).grupos;
const INDICE_EN = (grupos as unknown as { indice: { en: Omit<Texto, "slug"> } }).indice.en;
const SITE = "https://miiles.app";
const SOPORTADOS = ["es", "en"];
// Se muestran como máximo 2 filas de 4; el resto se nombra en texto y se invita a la biblioteca completa
const VISIBLES = 8;
const TOTAL = GRUPOS.reduce((n, g) => n + g.items.length, 0);
const RUTA: Record<Idioma, string> = { es: "animaciones", en: "animations" };
const T = {
  es: {
    index: { h1: "Animaciones con código para Reels, TikTok y YouTube", metaTitle: "Animaciones con código para Reels, TikTok y YouTube | Miiles", metaDescription: "Biblioteca de animaciones en Remotion y React: carruseles, galerías, textos animados, transiciones y motion UI. Ve la vista previa y copia el código.", intro: "Componentes de Remotion y React con su vista previa. Elige una categoría, mira cómo se mueve cada animación y copia el código con tus fotos y textos." },
    n: "animaciones", cta: "Ver la biblioteca completa", ctaTitle: (n: number) => `Esta es solo una parte: hay ${n} animaciones en la biblioteca`, ctaNote: "Busca la que viste y descubre más. Cada una trae vista previa y código listo para copiar.", ctaPoints: ["Vista previa de cada animación", "Código de Remotion y React", "Vertical y horizontal"], rest: "También en esta categoría", play: "Reproducir", use: "Usar este componente", both: "Vertical 9:16 y horizontal 16:9", one: "Vertical 9:16", back: "Animaciones", more: "Más animaciones", moreAria: "Más categorías",
  },
  en: {
    index: { ...INDICE_EN },
    n: "animations", cta: "See the full library", ctaTitle: (n: number) => `This is only a part: there are ${n} animations in the library`, ctaNote: "Find the one you saw and discover more. Each one comes with a preview and code ready to copy.", ctaPoints: ["Preview of every animation", "Remotion and React code", "Vertical and horizontal"], rest: "Also in this category", play: "Play", use: "Use this component", both: "Vertical 9:16 and horizontal 16:9", one: "Vertical 9:16", back: "Animations", more: "More animations", moreAria: "More categories",
  },
};
const txt = (g: Grupo, l: Idioma): Texto => (l === "en" ? g.en : g);
const rutaIndice = (l: Idioma) => `/${l}/${RUTA[l]}`;
const rutaGrupo = (g: Grupo, l: Idioma) => `${rutaIndice(l)}/${txt(g, l).slug}`;
const alternos = (es: string, en?: string) => [
  { hreflang: "es", href: `${SITE}${es}` },
  ...(en ? [{ hreflang: "en", href: `${SITE}${en}` }] : []),
  { hreflang: "x-default", href: `${SITE}${es}` },
];

function Tarjeta({ item, l }: { item: Item; l: Idioma }) {
  const [play, setPlay] = useState(false);
  const x = l === "en" ? item.en : item;
  const tt = T[l];
  return (
    <article className="flex flex-col gap-3">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-miiles-gray-200 bg-white">
        {play ? (
          <video src={item.v} poster={item.p} autoPlay muted loop playsInline preload="none" className="h-full w-full object-cover" />
        ) : (
          <button type="button" onClick={() => setPlay(true)} aria-label={`${tt.play}: ${x.t}`} className="group block h-full w-full">
            <img src={item.p} alt={x.t} width={720} height={1280} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-miiles-gray-200 bg-white">
              <Play className="h-4 w-4 text-black" />
            </span>
          </button>
        )}
      </div>
      <div>
        <h2 className="text-base font-normal leading-snug text-black">{x.t}</h2>
        <p className="mt-1 text-sm font-light leading-relaxed text-miiles-gray-400">{x.d}</p>
        <p className="mt-1 text-xs font-light text-miiles-gray-400">{item.h ? tt.both : tt.one}</p>
        <Link to={`/studio/componentes/${item.s}`} className="mt-2 inline-flex items-center gap-1 text-sm text-black hover:opacity-50 transition-opacity">
          {tt.use} <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}

const Marco = ({ children, l }: { children: React.ReactNode; l: Idioma }) => (
  <div className="min-h-screen bg-white text-black" lang={l}>
    <LandingNavbar />
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-28 md:px-8">{children}</main>
    <LandingFooter />
  </div>
);

export function AnimacionesIndex() {
  const { lang } = useParams();
  const l = (SOPORTADOS.includes(lang ?? "") ? lang : "es") as Idioma;
  const x = T[l].index;
  usePageSeo({ title: x.metaTitle, description: x.metaDescription, robots: "index, follow" });
  useHeadTags({
    canonical: `${SITE}${rutaIndice(l)}`,
    alternates: alternos(rutaIndice("es"), rutaIndice("en")),
    meta: [{ attr: "property", key: "og:url", content: `${SITE}${rutaIndice(l)}` }],
  }, [l]);
  const { pathname } = useLocation();
  if (!SOPORTADOS.includes(langOf(lang)) || pathname.replace(/\/$/, "") !== rutaIndice(l)) return <Navigate to={rutaIndice(l)} replace />;
  return (
    <Marco l={l}>
      <h1 className="text-3xl font-normal md:text-4xl">{x.h1}</h1>
      <p className="mt-3 max-w-2xl text-base font-light text-miiles-gray-400">{x.intro}</p>
      <div className="mt-10 grid gap-3 md:grid-cols-2">
        {GRUPOS.map((g) => (
          <Link key={g.slug} to={rutaGrupo(g, l)} className="group flex flex-col rounded-2xl border border-miiles-gray-200 bg-white p-5 transition-colors hover:bg-miiles-gray-50">
            <span className="flex items-start justify-between gap-4">
              <span className="text-lg font-normal leading-snug">{txt(g, l).h1}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-miiles-gray-400 group-hover:text-black" />
            </span>
            <span className="mt-2 text-sm font-light leading-relaxed text-miiles-gray-400">{txt(g, l).intro}</span>
            <span className="mt-3 text-xs font-light text-miiles-gray-400">{g.items.length} {T[l].n}</span>
          </Link>
        ))}
      </div>
    </Marco>
  );
}

export function AnimacionesGrupo() {
  const { lang, grupo } = useParams();
  const l = (SOPORTADOS.includes(lang ?? "") ? lang : "es") as Idioma;
  // El grupo se busca por su dirección en el idioma de la página; si llega con la del otro idioma, se redirige a la correcta
  const g = GRUPOS.find((x) => txt(x, l).slug === grupo);
  const otro = GRUPOS.find((x) => x.slug === grupo || x.en.slug === grupo);
  const x = g ? txt(g, l) : undefined;
  usePageSeo({ title: x?.metaTitle ?? "Miiles", description: x?.metaDescription ?? "", robots: g ? "index, follow" : "noindex" });
  useHeadTags(g && x ? {
    canonical: `${SITE}${rutaGrupo(g, l)}`,
    alternates: alternos(rutaGrupo(g, "es"), rutaGrupo(g, "en")),
    meta: [{ attr: "property", key: "og:url", content: `${SITE}${rutaGrupo(g, l)}` }],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: x.h1,
      description: x.metaDescription,
      url: `${SITE}${rutaGrupo(g, l)}`,
      inLanguage: l,
      mainEntity: { "@type": "ItemList", itemListElement: g.items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: l === "en" ? i.en.t : i.t })) },
    },
  } : {}, [grupo, l]);
  const { pathname } = useLocation();
  // ?ver=<animación>: los pines traen la animación que se vio y aquí pasa al primer lugar
  const [params] = useSearchParams();
  const ver = params.get("ver");
  if (!SOPORTADOS.includes(langOf(lang))) return <Navigate to={otro ? rutaGrupo(otro, "es") : rutaIndice("es")} replace />;
  if (g && pathname.replace(/\/$/, "") !== rutaGrupo(g, l)) return <Navigate to={rutaGrupo(g, l)} replace />;
  if (!g || !x) return <Navigate to={otro ? rutaGrupo(otro, l) : rutaIndice(l)} replace />;
  const ordenados = ver ? [...g.items].sort((a, b) => Number(b.s === ver) - Number(a.s === ver)) : g.items;
  return (
    <Marco l={l}>
      <Link to={rutaIndice(l)} className="text-sm font-light text-miiles-gray-400 hover:text-black">{T[l].back}</Link>
      <h1 className="mt-2 text-3xl font-normal md:text-4xl">{x.h1}</h1>
      <p className="mt-3 max-w-2xl text-base font-light text-miiles-gray-400">{x.intro}</p>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {ordenados.slice(0, VISIBLES).map((i) => <Tarjeta key={i.s} item={i} l={l} />)}
      </div>
      {ordenados.length > VISIBLES && (
        <div className="mt-10">
          <h2 className="text-base font-normal">{T[l].rest}</h2>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-light text-miiles-gray-400">
            {ordenados.slice(VISIBLES).map((i) => <li key={i.s}>{l === "en" ? i.en.t : i.t}</li>)}
          </ul>
        </div>
      )}
      <section className="mt-14 rounded-3xl border border-miiles-gray-200 bg-miiles-gray-50 px-6 py-10 text-center md:px-12 md:py-14">
        <h2 className="mx-auto max-w-2xl text-2xl font-normal leading-tight md:text-4xl">{T[l].ctaTitle(TOTAL)}</h2>
        <p className="mx-auto mt-4 max-w-xl text-base font-light text-miiles-gray-400 md:text-lg">{T[l].ctaNote}</p>
        <Link to="/studio" className="mt-8 inline-flex items-center gap-3 rounded-full bg-black px-8 py-4 text-base text-white transition-opacity hover:opacity-80 md:text-lg">
          {T[l].cta} <ArrowUpRight className="h-5 w-5" />
        </Link>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm font-light text-miiles-gray-400">
          {T[l].ctaPoints.map((p) => <li key={p}>{p}</li>)}
        </ul>
      </section>
      <nav aria-label={T[l].moreAria} className="mt-16 border-t border-miiles-gray-200 pt-6">
        <h2 className="text-base font-normal">{T[l].more}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {GRUPOS.filter((o) => o.slug !== g.slug).map((o) => (
            <li key={o.slug}><Link to={rutaGrupo(o, l)} className="inline-block rounded-full border border-miiles-gray-200 px-3 py-1 text-sm font-light hover:bg-miiles-gray-50">{txt(o, l).h1}</Link></li>
          ))}
        </ul>
      </nav>
    </Marco>
  );
}
