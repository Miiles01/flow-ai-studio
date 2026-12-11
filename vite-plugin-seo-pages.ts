/*
  SEO por página (para Google y los sitelinks).

  La app es una SPA: sin esto, el HTML que recibe Google en /es/precios dice que es el home
  (mismo <title> y canonical https://miiles.app/), así que Google tiende a juntar todas las
  páginas con el home. Al terminar la compilación, este plugin copia dist/index.html una vez por
  cada página pública y por idioma (dist/es/precios/index.html y dist/es/precios.html) con su
  propio título, descripción, canonical, hreflang y Open Graph. React sigue funcionando igual.

  Los textos salen de las mismas traducciones que usa cada página (src/locales/…); si cambias
  un seoTitle en el JSON, aquí cambia solo. Para agregar una página, súmala a PAGINAS.
*/
import fs from "fs";
import path from "path";
import type { Plugin } from "vite";

const SITE = "https://miiles.app";
const LANGS = ["es", "en", "pt", "fr"] as const;
type Lang = (typeof LANGS)[number];
const OG_LOCALE: Record<Lang, string> = { es: "es_MX", en: "en_US", pt: "pt_BR", fr: "fr_FR" };

type Texto = { key: string } | Partial<Record<Lang, string>>;
type Pagina = { ruta: string; titulo: Texto; descripcion: Texto };

const PAGINAS: Pagina[] = [
  { ruta: "", titulo: { key: "home.landing.seo_title" }, descripcion: { key: "home.landing.seo_description" } },
  { ruta: "funciones", titulo: { key: "features.seoTitle" }, descripcion: { key: "features.seoDescription" } },
  { ruta: "precios", titulo: { key: "pricing.seoTitle" }, descripcion: { key: "pricing.seoDescription" } },
  { ruta: "acerca-de", titulo: { key: "about.seoTitle" }, descripcion: { key: "about.seoDescription" } },
  { ruta: "afiliados", titulo: { key: "affiliates.seoTitle" }, descripcion: { key: "affiliates.seoDescription" } },
  {
    ruta: "blog",
    // Mismos textos que src/pages/Blog.tsx
    titulo: { es: "Miiles Blog: IA para creadores de contenido", en: "Miiles Blog: AI for content creators" },
    descripcion: {
      es: "Novedades de Miiles, guías para creadores de contenido y freelancers, y cómo usar la IA para tu portafolio, tus clientes y tus campañas.",
      en: "Miiles news, guides for content creators and freelancers, and how to use AI for your portfolio, clients and campaigns.",
    },
  },
  {
    ruta: "marca",
    // Mismos textos que src/pages/Marca.tsx
    titulo: { es: "Kit de marca de Miiles: logotipo, ícono y colores", en: "Miiles brand kit: logo, icon and colors", pt: "Kit de marca da Miiles: logotipo, ícone e cores", fr: "Kit de marque Miiles : logo, icône et couleurs" },
    descripcion: {
      es: "Descarga el logotipo de Miiles en SVG y PNG, el ícono y la paleta de colores oficial para usarlos en artículos, presentaciones y colaboraciones.",
      en: "Download the Miiles logo in SVG and PNG, the icon and the official color palette for articles, presentations and partnerships.",
      pt: "Baixe o logotipo da Miiles em SVG e PNG, o ícone e a paleta de cores oficial para artigos, apresentações e parcerias.",
      fr: "Téléchargez le logo Miiles en SVG et PNG, l’icône et la palette de couleurs officielle pour vos articles, présentations et partenariats.",
    },
  },
  {
    ruta: "terminos",
    titulo: { es: "Términos y condiciones | Miiles", en: "Terms and conditions | Miiles", pt: "Termos e condições | Miiles", fr: "Conditions générales | Miiles" },
    descripcion: {
      es: "Términos y condiciones de uso de Miiles, la herramienta con IA para creadores de contenido, diseñadores y creativos.",
      en: "Terms and conditions for using Miiles, the AI tool for content creators, designers and creatives.",
      pt: "Termos e condições de uso do Miiles, a ferramenta com IA para criadores de conteúdo, designers e criativos.",
      fr: "Conditions générales d’utilisation de Miiles, l’outil d’IA pour les créateurs de contenu, designers et créatifs.",
    },
  },
  {
    ruta: "privacidad",
    titulo: { es: "Política de privacidad | Miiles", en: "Privacy policy | Miiles", pt: "Política de privacidade | Miiles", fr: "Politique de confidentialité | Miiles" },
    descripcion: {
      es: "Cómo Miiles recopila, usa y protege tus datos.",
      en: "How Miiles collects, uses and protects your data.",
      pt: "Como o Miiles coleta, usa e protege seus dados.",
      fr: "Comment Miiles collecte, utilise et protège vos données.",
    },
  },
];

// Traducciones: src/locales/<lang>.json + src/locales/<lang>/<sección>.json → "<sección>.clave"
const cargarTextos = (raiz: string, lang: Lang): Record<string, unknown> => {
  const dir = path.join(raiz, "src/locales");
  const base = JSON.parse(fs.readFileSync(path.join(dir, `${lang}.json`), "utf8"));
  const sub = path.join(dir, lang);
  if (fs.existsSync(sub)) {
    for (const f of fs.readdirSync(sub)) {
      if (f.endsWith(".json")) base[f.replace(/\.json$/, "")] = JSON.parse(fs.readFileSync(path.join(sub, f), "utf8"));
    }
  }
  return base;
};
const leer = (obj: Record<string, unknown>, clave: string): string | undefined => {
  const v = clave.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
  return typeof v === "string" ? v : undefined;
};
const resolver = (t: Texto, textos: Record<string, unknown>, lang: Lang): string | undefined =>
  "key" in t ? leer(textos, t.key as string) : (t as Partial<Record<Lang, string>>)[lang];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const url = (lang: string, ruta: string) => `${SITE}/${lang}/${ruta}`.replace(/\/$/, ruta ? "" : "/");

type RutaLegal = "privacidad" | "terminos";
const CONTENIDO_LEGAL: Record<RutaLegal, { clave: "privacy" | "terms"; secciones: { titulo: number; parrafos: number[] }[] }> = {
  privacidad: {
    clave: "privacy",
    secciones: [
      { titulo: 1, parrafos: [11, 12] },
      { titulo: 2, parrafos: [13, 14] },
      { titulo: 3, parrafos: [15, 16, 23] },
      { titulo: 4, parrafos: [17, 18, 24] },
      { titulo: 5, parrafos: [19, 20] },
      { titulo: 6, parrafos: [21, 22] },
    ],
  },
  terminos: {
    clave: "terms",
    secciones: [
      { titulo: 1, parrafos: [11, 12] },
      { titulo: 2, parrafos: [13, 14] },
      { titulo: 3, parrafos: [15, 16] },
      { titulo: 4, parrafos: [17, 18] },
      { titulo: 5, parrafos: [19, 20] },
      { titulo: 6, parrafos: [21, 22] },
    ],
  },
};

// Texto disponible sin JavaScript. createRoot lo reemplaza al montar la página normal de React.
const htmlLegal = (ruta: RutaLegal, textos: Record<string, unknown>): string => {
  const { clave, secciones } = CONTENIDO_LEGAL[ruta];
  const texto = (n: number): string => {
    const valor = leer(textos, `legal.${clave}.text${n}`);
    if (!valor) throw new Error(`[seo-pages] Falta legal.${clave}.text${n}`);
    return esc(valor);
  };
  const indice = secciones.map(({ titulo }) => `<li>${texto(titulo)}</li>`).join("");
  const cuerpo = secciones
    .map(({ titulo, parrafos }) => `<section><h2>${texto(titulo)}</h2>${parrafos.map((n) => `<p>${texto(n)}</p>`).join("")}</section>`)
    .join("");
  return `<main data-prerender="legal"><p>${texto(7)}</p><h1>${texto(8)}</h1><p>${texto(9)}</p><nav aria-label="${texto(10)}"><h2>${texto(10)}</h2><ul>${indice}</ul></nav>${cuerpo}</main>`;
};

export default function seoPages(): Plugin {
  let raiz = process.cwd();
  let salida = "dist";
  return {
    name: "miiles-seo-pages",
    apply: "build",
    configResolved(c) { raiz = c.root; salida = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      const plantilla = path.join(salida, "index.html");
      if (!fs.existsSync(plantilla)) return;
      const html = fs.readFileSync(plantilla, "utf8");
      const textos = Object.fromEntries(LANGS.map((l) => [l, cargarTextos(raiz, l)])) as Record<Lang, Record<string, unknown>>;
      let n = 0;
      for (const p of PAGINAS) {
        // Idiomas que tienen título y descripción para esta página
        const idiomas = LANGS.filter((l) => resolver(p.titulo, textos[l], l) && resolver(p.descripcion, textos[l], l));
        const alternos =
          idiomas.map((l) => `    <link rel="alternate" hreflang="${l}" href="${url(l, p.ruta)}" data-prerender />`).join("\n") +
          `\n    <link rel="alternate" hreflang="x-default" href="${url("es", p.ruta)}" data-prerender />`;
        for (const l of idiomas) {
          const titulo = esc(resolver(p.titulo, textos[l], l)!);
          const desc = esc(resolver(p.descripcion, textos[l], l)!);
          const canon = url(l, p.ruta);
          let out = html
            .replace(/<html lang="[^"]*"/, `<html lang="${l}"`)
            .replace(/<title>[^<]*<\/title>/, `<title>${titulo}</title>`)
            .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${desc}" />`)
            .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canon}" />\n${alternos}`)
            .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canon}" />`)
            .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${titulo}" />`)
            .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${desc}" />`)
            .replace(/<meta property="og:locale" content="[^"]*"\s*\/?>/, `<meta property="og:locale" content="${OG_LOCALE[l]}" />`)
            .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${titulo}" />`)
            .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${desc}" />`);
          if (p.ruta === "privacidad" || p.ruta === "terminos") {
            const contenido = htmlLegal(p.ruta, textos[l]);
            const conContenido = out.replace('<div id="root"></div>', `<div id="root">${contenido}</div>`);
            if (conContenido === out) throw new Error(`[seo-pages] No se encontró #root para ${l}/${p.ruta}`);
            out = conContenido;
          }
          // /es/precios/index.html y /es/precios.html (según cómo sirva el hosting la dirección sin "/")
          const dir = path.join(salida, l, p.ruta);
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, "index.html"), out);
          if (p.ruta) fs.writeFileSync(path.join(salida, l, `${p.ruta}.html`), out);
          if (l === "es" && (p.ruta === "privacidad" || p.ruta === "terminos")) {
            const dirSinIdioma = path.join(salida, p.ruta);
            fs.mkdirSync(dirSinIdioma, { recursive: true });
            fs.writeFileSync(path.join(dirSinIdioma, "index.html"), out);
            fs.writeFileSync(path.join(salida, `${p.ruta}.html`), out);
          }
          n++;
        }
      }
      // Artículos publicados de Miiles Blog (es/en): título, descripción, canonical, hreflang e imagen propios
      type Post = { published: boolean; date: string; cover?: string } & Record<"es" | "en", { slug: string; title: string; metaTitle?: string; description: string }>;
      const posts = (JSON.parse(fs.readFileSync(path.join(raiz, "src/data/blog-posts.json"), "utf8")) as Post[]).filter((p) => p.published);
      for (const post of posts) {
        const ruta = (l: "es" | "en") => `blog/${post[l].slug}`;
        const alternos =
          (["es", "en"] as const).map((l) => `    <link rel="alternate" hreflang="${l}" href="${url(l, ruta(l))}" data-prerender />`).join("\n") +
          `\n    <link rel="alternate" hreflang="x-default" href="${url("es", ruta("es"))}" data-prerender />`;
        for (const l of ["es", "en"] as const) {
          const titulo = esc(post[l].metaTitle ?? post[l].title);
          const desc = esc(post[l].description);
          const canon = url(l, ruta(l));
          let out = html
            .replace(/<html lang="[^"]*"/, `<html lang="${l}"`)
            .replace(/<title>[^<]*<\/title>/, `<title>${titulo}</title>`)
            .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${desc}" />`)
            .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canon}" />\n${alternos}`)
            .replace(/<meta property="og:type" content="[^"]*"\s*\/?>/, `<meta property="og:type" content="article" />`)
            .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canon}" />`)
            .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${titulo}" />`)
            .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${desc}" />`)
            .replace(/<meta property="og:locale" content="[^"]*"\s*\/?>/, `<meta property="og:locale" content="${OG_LOCALE[l]}" />`)
            .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${titulo}" />`)
            .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${desc}" />`);
          if (post.cover) {
            out = out
              .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${SITE}${post.cover}" />`)
              .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${SITE}${post.cover}" />`);
          }
          const dir = path.join(salida, l, ruta(l));
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, "index.html"), out);
          fs.writeFileSync(path.join(salida, l, `${ruta(l)}.html`), out);
          n++;
        }
      }
      // Biblioteca de animaciones (español e inglés): /es/animaciones, /en/animations y una página por categoría.
      // Lleva el texto y los enlaces en el HTML para que Google y Pinterest lean la página sin JavaScript.
      type TextoAnim = { slug: string; h1: string; metaTitle: string; metaDescription: string; intro: string };
      type GrupoAnim = TextoAnim & { items: { s: string; t: string; d: string; en: { t: string; d: string } }[]; en: TextoAnim };
      const datosAnim = JSON.parse(fs.readFileSync(path.join(raiz, "src/data/animaciones-publicas.json"), "utf8")) as { grupos: GrupoAnim[]; indice: { en: Omit<TextoAnim, "slug"> } };
      const RUTA_ANIM = { es: "animaciones", en: "animations" } as const;
      const indiceEs = { h1: "Animaciones con código para Reels, TikTok y YouTube", metaTitle: "Animaciones con código para Reels, TikTok y YouTube | Miiles", metaDescription: "Biblioteca de animaciones en Remotion y React: carruseles, galerías, textos animados, transiciones y motion UI. Ve la vista previa y copia el código." };
      const gruposLang = (l: "es" | "en") => datosAnim.grupos.map((g) => (l === "en" ? g.en : g));
      const rutaAnim = (l: "es" | "en", slug?: string) => `${RUTA_ANIM[l]}${slug ? `/${slug}` : ""}`;
      type PaginaAnim = { l: "es" | "en"; ruta: string; par: Record<"es" | "en", string>; titulo: string; desc: string; cuerpo: string };
      const paginasAnim: PaginaAnim[] = [];
      for (const l of ["es", "en"] as const) {
        const idx = l === "es" ? indiceEs : datosAnim.indice.en;
        paginasAnim.push({
          l, ruta: rutaAnim(l), par: { es: rutaAnim("es"), en: rutaAnim("en") },
          titulo: idx.metaTitle, desc: idx.metaDescription,
          cuerpo: `<h1>${esc(idx.h1)}</h1><ul>${gruposLang(l).map((g) => `<li><a href="/${l}/${rutaAnim(l, g.slug)}">${esc(g.h1)}</a></li>`).join("")}</ul>`,
        });
        datosAnim.grupos.forEach((g) => {
          const x = l === "en" ? g.en : g;
          paginasAnim.push({
            l, ruta: rutaAnim(l, x.slug), par: { es: rutaAnim("es", g.slug), en: rutaAnim("en", g.en.slug) },
            titulo: x.metaTitle, desc: x.metaDescription,
            cuerpo: `<h1>${esc(x.h1)}</h1><p>${esc(x.intro)}</p><ul>${g.items.slice(0, 8).map((i) => `<li><strong>${esc(l === "en" ? i.en.t : i.t)}</strong>: ${esc(l === "en" ? i.en.d : i.d)}</li>`).join("")}</ul>${g.items.length > 8 ? `<ul>${g.items.slice(8).map((i) => `<li>${esc(l === "en" ? i.en.t : i.t)}</li>`).join("")}</ul>` : ""}`,
          });
        });
      }
      for (const a of paginasAnim) {
        const titulo = esc(a.titulo);
        const desc = esc(a.desc);
        const canon = url(a.l, a.ruta);
        const alternos =
          `    <link rel="alternate" hreflang="es" href="${url("es", a.par.es)}" data-prerender />\n` +
          `    <link rel="alternate" hreflang="en" href="${url("en", a.par.en)}" data-prerender />\n` +
          `    <link rel="alternate" hreflang="x-default" href="${url("es", a.par.es)}" data-prerender />`;
        let out = html
          .replace(/<html lang="[^"]*"/, `<html lang="${a.l}"`)
          .replace(/<title>[^<]*<\/title>/, `<title>${titulo}</title>`)
          .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${desc}" />`)
          .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canon}" />\n${alternos}`)
          .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canon}" />`)
          .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${titulo}" />`)
          .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${desc}" />`)
          .replace(/<meta property="og:locale" content="[^"]*"\s*\/?>/, `<meta property="og:locale" content="${OG_LOCALE[a.l]}" />`)
          .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${titulo}" />`)
          .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${desc}" />`);
        const conContenido = out.replace('<div id="root"></div>', `<div id="root"><main data-prerender="animaciones">${a.cuerpo}</main></div>`);
        if (conContenido === out) throw new Error(`[seo-pages] No se encontró #root para ${a.l}/${a.ruta}`);
        out = conContenido;
        const dir = path.join(salida, a.l, a.ruta);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), out);
        fs.writeFileSync(path.join(salida, a.l, `${a.ruta}.html`), out);
        n++;
      }
      console.log(`[seo-pages] ${n} páginas con su propio título y canonical`);
    },
  };
}
