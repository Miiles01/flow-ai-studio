import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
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

type Item = { s: string; t: string; d: string; p: string; v: string; h?: number };
type Grupo = { slug: string; h1: string; metaTitle: string; metaDescription: string; intro: string; items: Item[] };
const GRUPOS = grupos as Grupo[];
const SITE = "https://miiles.app";

function Tarjeta({ item }: { item: Item }) {
  const [play, setPlay] = useState(false);
  return (
    <article className="flex flex-col gap-3">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-miiles-gray-200 bg-white">
        {play ? (
          <video src={item.v} poster={item.p} autoPlay muted loop playsInline preload="none" className="h-full w-full object-cover" />
        ) : (
          <button type="button" onClick={() => setPlay(true)} aria-label={`Reproducir: ${item.t}`} className="group block h-full w-full">
            <img src={item.p} alt={item.t} width={720} height={1280} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-miiles-gray-200 bg-white">
              <Play className="h-4 w-4 text-black" />
            </span>
          </button>
        )}
      </div>
      <div>
        <h2 className="text-base font-normal leading-snug text-black">{item.t}</h2>
        <p className="mt-1 text-sm font-light leading-relaxed text-miiles-gray-400">{item.d}</p>
        <p className="mt-1 text-xs font-light text-miiles-gray-400">{item.h ? "Vertical 9:16 y horizontal 16:9" : "Vertical 9:16"}</p>
        <Link to={`/studio/componentes/${item.s}`} className="mt-2 inline-flex items-center gap-1 text-sm text-black hover:opacity-50 transition-opacity">
          Usar este componente <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}

const Marco = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-white text-black" lang="es">
    <LandingNavbar />
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-28 md:px-8">{children}</main>
    <LandingFooter />
  </div>
);

export function AnimacionesIndex() {
  const { lang } = useParams();
  const title = "Animaciones con código para Reels, TikTok y YouTube | Miiles";
  const description = "Biblioteca de animaciones en Remotion y React: carruseles, galerías, textos animados, transiciones y motion UI. Ve la vista previa y copia el código.";
  usePageSeo({ title, description, robots: "index, follow" });
  useHeadTags({
    canonical: `${SITE}/es/animaciones`,
    alternates: [{ hreflang: "es", href: `${SITE}/es/animaciones` }, { hreflang: "x-default", href: `${SITE}/es/animaciones` }],
    meta: [{ attr: "property", key: "og:url", content: `${SITE}/es/animaciones` }],
  }, []);
  if (langOf(lang) !== "es") return <Navigate to="/es/animaciones" replace />;
  return (
    <Marco>
      <h1 className="text-3xl font-normal md:text-4xl">Animaciones con código para Reels, TikTok y YouTube</h1>
      <p className="mt-3 max-w-2xl text-base font-light text-miiles-gray-400">
        Componentes de Remotion y React con su vista previa. Elige una categoría, mira cómo se mueve cada animación y copia el código con tus fotos y textos.
      </p>
      <div className="mt-10 grid gap-3 md:grid-cols-2">
        {GRUPOS.map((g) => (
          <Link key={g.slug} to={`/es/animaciones/${g.slug}`} className="group flex flex-col rounded-2xl border border-miiles-gray-200 bg-white p-5 transition-colors hover:bg-miiles-gray-50">
            <span className="flex items-start justify-between gap-4">
              <span className="text-lg font-normal leading-snug">{g.h1}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-miiles-gray-400 group-hover:text-black" />
            </span>
            <span className="mt-2 text-sm font-light leading-relaxed text-miiles-gray-400">{g.intro}</span>
            <span className="mt-3 text-xs font-light text-miiles-gray-400">{g.items.length} animaciones</span>
          </Link>
        ))}
      </div>
    </Marco>
  );
}

export function AnimacionesGrupo() {
  const { lang, grupo } = useParams();
  const g = GRUPOS.find((x) => x.slug === grupo);
  const url = `${SITE}/es/animaciones/${grupo}`;
  usePageSeo({ title: g?.metaTitle ?? "Animaciones | Miiles", description: g?.metaDescription ?? "", robots: g ? "index, follow" : "noindex" });
  useHeadTags(g ? {
    canonical: url,
    alternates: [{ hreflang: "es", href: url }, { hreflang: "x-default", href: url }],
    meta: [{ attr: "property", key: "og:url", content: url }],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: g.h1,
      description: g.metaDescription,
      url,
      inLanguage: "es",
      mainEntity: { "@type": "ItemList", itemListElement: g.items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.t })) },
    },
  } : {}, [grupo]);
  if (langOf(lang) !== "es") return <Navigate to={`/es/animaciones/${grupo ?? ""}`} replace />;
  if (!g) return <Navigate to="/es/animaciones" replace />;
  return (
    <Marco>
      <Link to="/es/animaciones" className="text-sm font-light text-miiles-gray-400 hover:text-black">Animaciones</Link>
      <h1 className="mt-2 text-3xl font-normal md:text-4xl">{g.h1}</h1>
      <p className="mt-3 max-w-2xl text-base font-light text-miiles-gray-400">{g.intro}</p>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {g.items.map((i) => <Tarjeta key={i.s} item={i} />)}
      </div>
      <nav aria-label="Más categorías" className="mt-16 border-t border-miiles-gray-200 pt-6">
        <h2 className="text-base font-normal">Más animaciones</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {GRUPOS.filter((x) => x.slug !== g.slug).map((x) => (
            <li key={x.slug}><Link to={`/es/animaciones/${x.slug}`} className="inline-block rounded-full border border-miiles-gray-200 px-3 py-1 text-sm font-light hover:bg-miiles-gray-50">{x.h1}</Link></li>
          ))}
        </ul>
      </nav>
    </Marco>
  );
}
