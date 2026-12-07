import { useState } from "react";
import { useTranslation } from "react-i18next";
import LandingNavbar from "@/components/LandingNavbar";
import LandingFooter from "@/components/LandingFooter";
import { usePageSeo } from "@/hooks/usePageSeo";
import { useHeadTags } from "@/hooks/useHeadTags";
import { langOf, pickLang } from "@/i18n";
import { ArrowDown, Check, Copy } from "lucide-react";

/*
  Kit de marca de Miiles (/:lang/marca): logotipo, ícono y colores para descargar.
  Además de servir a prensa y aliados, le da a Google una página indexada donde el logo
  aparece con texto y nombre de archivo «Miiles» (ayuda a Google Imágenes). Los archivos
  viven en public/ y también se listan en el sitemap de imágenes.
*/

type Archivo = { etiqueta: string; href: string; nombre: string };
type Recurso = { id: string; titulo: string; texto: string; vista: string; alt: string; oscuro?: boolean; archivos: Archivo[] };

const COLORES = [
  { nombre: "Azul Miiles", hex: "#4059F1" },
  { nombre: "Rosa", hex: "#FCB5B9" },
  { nombre: "Lavanda", hex: "#E8ECFE" },
  { nombre: "Negro", hex: "#111111" },
  { nombre: "Blanco", hex: "#FFFFFF" },
];

const Marca = () => {
  const { i18n } = useTranslation();
  const lang = langOf(i18n.language);
  const T = <V,>(o: { es: V; en: V; pt?: V; fr?: V }) => pickLang(o, i18n.language);
  const [copiado, setCopiado] = useState<string | null>(null);

  const titulo = T({ es: "Kit de marca de Miiles: logotipo, ícono y colores", en: "Miiles brand kit: logo, icon and colors", pt: "Kit de marca da Miiles: logotipo, ícone e cores", fr: "Kit de marque Miiles : logo, icône et couleurs" });
  const descripcion = T({
    es: "Descarga el logotipo de Miiles en SVG y PNG, el ícono y la paleta de colores oficial para usarlos en artículos, presentaciones y colaboraciones.",
    en: "Download the Miiles logo in SVG and PNG, the icon and the official color palette for articles, presentations and partnerships.",
    pt: "Baixe o logotipo da Miiles em SVG e PNG, o ícone e a paleta de cores oficial para artigos, apresentações e parcerias.",
    fr: "Téléchargez le logo Miiles en SVG et PNG, l’icône et la palette de couleurs officielle pour vos articles, présentations et partenariats.",
  });
  const url = `https://miiles.app/${lang}/marca`;
  usePageSeo({ title: titulo, description: descripcion, robots: "index, follow" });
  useHeadTags({
    canonical: url,
    alternates: [
      { hreflang: "es", href: "https://miiles.app/es/marca" },
      { hreflang: "en", href: "https://miiles.app/en/marca" },
      { hreflang: "pt", href: "https://miiles.app/pt/marca" },
      { hreflang: "fr", href: "https://miiles.app/fr/marca" },
      { hreflang: "x-default", href: "https://miiles.app/es/marca" },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: titulo,
      url,
      description: descripcion,
      primaryImageOfPage: { "@type": "ImageObject", url: "https://miiles.app/miiles-logo.png", name: "Logo de Miiles" },
      image: [
        { "@type": "ImageObject", url: "https://miiles.app/miiles-logo.png", name: "Logo de Miiles", width: 512, height: 512 },
        { "@type": "ImageObject", url: "https://miiles.app/miiles-logotipo.png", name: "Logotipo de Miiles", width: 1200, height: 400 },
        { "@type": "ImageObject", url: "https://miiles.app/logotipo.svg", name: "Logotipo de Miiles (SVG)" },
        { "@type": "ImageObject", url: "https://miiles.app/miiles-logo-completo.png", name: "Logo completo de Miiles", width: 993, height: 350 },
      ],
      about: { "@type": "Organization", name: "Miiles", url: "https://miiles.app/", logo: "https://miiles.app/miiles-logo.png" },
    },
  }, [lang]);

  const descargar = T({ es: "Descargar", en: "Download", pt: "Baixar", fr: "Télécharger" });
  const recursos: Recurso[] = [
    {
      id: "logotipo",
      titulo: T({ es: "Logotipo de Miiles", en: "Miiles logo", pt: "Logotipo da Miiles", fr: "Logo Miiles" }),
      texto: T({ es: "La versión principal, en negro, para fondos claros.", en: "The main version, in black, for light backgrounds.", pt: "A versão principal, em preto, para fundos claros.", fr: "La version principale, en noir, pour les fonds clairs." }),
      vista: "/logotipo.svg",
      alt: "Logotipo de Miiles en negro",
      archivos: [
        { etiqueta: "SVG", href: "/logotipo.svg", nombre: "miiles-logotipo.svg" },
        { etiqueta: "PNG", href: "/miiles-logotipo.png", nombre: "miiles-logotipo.png" },
      ],
    },
    {
      id: "logotipo-blanco",
      titulo: T({ es: "Logotipo en blanco", en: "White logo", pt: "Logotipo em branco", fr: "Logo blanc" }),
      texto: T({ es: "Para fotos y fondos oscuros.", en: "For photos and dark backgrounds.", pt: "Para fotos e fundos escuros.", fr: "Pour les photos et les fonds sombres." }),
      vista: "/logotipo-blanco.svg",
      alt: "Logotipo de Miiles en blanco",
      oscuro: true,
      archivos: [
        { etiqueta: "SVG", href: "/logotipo-blanco.svg", nombre: "miiles-logotipo-blanco.svg" },
        { etiqueta: "PNG", href: "/miiles-logotipo-blanco.png", nombre: "miiles-logotipo-blanco.png" },
      ],
    },
    {
      id: "icono",
      titulo: T({ es: "Ícono de Miiles", en: "Miiles icon", pt: "Ícone da Miiles", fr: "Icône Miiles" }),
      texto: T({ es: "La estrella de Miiles, para avatares, apps y espacios cuadrados.", en: "The Miiles star, for avatars, apps and square spaces.", pt: "A estrela da Miiles, para avatares, apps e espaços quadrados.", fr: "L’étoile Miiles, pour les avatars, les apps et les formats carrés." }),
      vista: "/favicon.png",
      alt: "Ícono de Miiles: estrella de cuatro puntas en degradado azul y rosa",
      archivos: [
        { etiqueta: T({ es: "PNG transparente", en: "Transparent PNG", pt: "PNG transparente", fr: "PNG transparent" }), href: "/favicon.png", nombre: "miiles-icono.png" },
        { etiqueta: T({ es: "PNG con fondo", en: "PNG with background", pt: "PNG com fundo", fr: "PNG avec fond" }), href: "/miiles-logo.png", nombre: "miiles-icono-fondo.png" },
      ],
    },
    {
      id: "completo",
      titulo: T({ es: "Logotipo con isotipo", en: "Logo with icon", pt: "Logotipo com ícone", fr: "Logo avec icône" }),
      texto: T({ es: "La estrella y el logotipo juntos, la versión completa de la marca.", en: "The star and the logo together, the full version of the brand.", pt: "A estrela e o logotipo juntos, a versão completa da marca.", fr: "L’étoile et le logo ensemble, la version complète de la marque." }),
      vista: "/miiles-logo-completo.png",
      alt: "Logo completo de Miiles: estrella de cuatro puntas y logotipo",
      archivos: [
        { etiqueta: T({ es: "PNG transparente", en: "Transparent PNG", pt: "PNG transparente", fr: "PNG transparent" }), href: "/miiles-logo-completo.png", nombre: "miiles-logo-completo.png" },
        { etiqueta: T({ es: "PNG con fondo", en: "PNG with background", pt: "PNG com fundo", fr: "PNG avec fond" }), href: "/miiles-logo-completo-fondo.png", nombre: "miiles-logo-completo-fondo.png" },
      ],
    },
  ];

  const copiar = async (hex: string) => {
    try { await navigator.clipboard.writeText(hex); setCopiado(hex); setTimeout(() => setCopiado(null), 1400); } catch { /* sin portapapeles */ }
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <LandingNavbar isLanding={false} />
      <main className="mx-auto max-w-6xl px-6 pt-36 pb-24 md:pt-44">
        <p className="text-sm font-light text-black/50">{T({ es: "Recursos", en: "Resources", pt: "Recursos", fr: "Ressources" })}</p>
        <h1 className="mt-3 max-w-3xl text-5xl font-normal leading-[1.05] tracking-[-0.035em] [text-wrap:balance] md:text-7xl">
          {T({ es: "Kit de marca de Miiles", en: "Miiles brand kit", pt: "Kit de marca da Miiles", fr: "Kit de marque Miiles" })}
        </h1>
        <p className="mt-6 max-w-2xl text-lg font-light leading-relaxed text-black/70 [text-wrap:pretty]">{descripcion}</p>

        <section aria-label={T({ es: "Logotipos e ícono", en: "Logos and icon", pt: "Logotipos e ícone", fr: "Logos et icône" })} className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-2">
          {recursos.map((r) => (
            <article key={r.id} className="flex flex-col overflow-hidden rounded-3xl bg-[#F5F6F8]">
              <div className={`flex aspect-[16/9] items-center justify-center p-10 ${r.oscuro ? "bg-[#111111]" : "bg-[#F5F6F8]"}`}>
                <img src={r.vista} alt={r.alt} loading="lazy" className="max-h-full max-w-[78%] object-contain" />
              </div>
              <div className="flex flex-1 flex-col gap-4 bg-white p-6 md:p-7">
                <div>
                  <h2 className="text-2xl font-normal tracking-tight">{r.titulo}</h2>
                  <p className="mt-1.5 text-[15px] font-light text-black/60">{r.texto}</p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  {r.archivos.map((a) => (
                    <a key={a.href} href={a.href} download={a.nombre} className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-2.5 text-sm text-white transition-colors hover:bg-[#4059F1]">
                      <ArrowDown size={15} strokeWidth={1.8} aria-hidden="true" />
                      {descargar} {a.etiqueta}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="colores" className="mt-20">
          <h2 id="colores" className="text-3xl font-normal tracking-tight md:text-4xl">{T({ es: "Colores", en: "Colors", pt: "Cores", fr: "Couleurs" })}</h2>
          <p className="mt-2 text-[15px] font-light text-black/60">{T({ es: "Toca un color para copiar su código.", en: "Tap a color to copy its code.", pt: "Toque em uma cor para copiar o código.", fr: "Touchez une couleur pour copier son code." })}</p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {COLORES.map((c) => (
              <button key={c.hex} type="button" onClick={() => copiar(c.hex)} className="group text-left">
                <span className="block aspect-square w-full rounded-2xl ring-1 ring-black/[0.06]" style={{ background: c.hex }} />
                <span className="mt-3 block text-sm">{c.nombre}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs font-light text-black/50">
                  {copiado === c.hex ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-100" />}
                  {copiado === c.hex ? T({ es: "Copiado", en: "Copied", pt: "Copiado", fr: "Copié" }) : c.hex}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="uso" className="mt-20 max-w-2xl">
          <h2 id="uso" className="text-3xl font-normal tracking-tight md:text-4xl">{T({ es: "Cómo usarlo", en: "How to use it", pt: "Como usar", fr: "Comment l’utiliser" })}</h2>
          <ul className="mt-6 flex flex-col gap-3 text-[15px] font-light leading-relaxed text-black/70">
            <li>{T({ es: "Usa el logotipo en negro sobre fondos claros y el blanco sobre fondos oscuros o fotos.", en: "Use the black logo on light backgrounds and the white one on dark backgrounds or photos.", pt: "Use o logotipo preto em fundos claros e o branco em fundos escuros ou fotos.", fr: "Utilisez le logo noir sur fond clair et le blanc sur fond sombre ou sur photo." })}</li>
            <li>{T({ es: "Déjale aire alrededor y no lo estires, gires ni cambies de color.", en: "Leave space around it and don’t stretch, rotate or recolor it.", pt: "Deixe espaço ao redor e não estique, gire nem mude a cor.", fr: "Laissez de l’espace autour et ne l’étirez pas, ne le tournez pas et n’en changez pas la couleur." })}</li>
            <li>{T({ es: "Escribe el nombre como «Miiles», con dos íes.", en: "Write the name as “Miiles”, with two i’s.", pt: "Escreva o nome como “Miiles”, com dois is.", fr: "Écrivez le nom « Miiles », avec deux i." })}</li>
          </ul>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
};

export default Marca;
