// Genera public/sitemap.xml con las páginas públicas, Blog y Documentación.
// Corre solo antes de cada build (npm run build → prebuild). Para regenerarlo a mano: node scripts/build-sitemap.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://miiles.app";
const PAGES = ["", "funciones", "precios", "acerca-de", "afiliados", "blog", "docs", "marca", "terminos", "privacidad"];
const posts = JSON.parse(fs.readFileSync(path.join(root, "src/data/blog-posts.json"), "utf8")).filter((p) => p.published);
const animaciones = JSON.parse(fs.readFileSync(path.join(root, "src/data/animaciones-publicas.json"), "utf8")).grupos;
const docsDir = path.join(root, "src/locales/es/documentation");
const docs = fs.readdirSync(docsDir).filter((file) => file.endsWith(".json")).map((file) => JSON.parse(fs.readFileSync(path.join(docsDir, file), "utf8")));

// Imágenes de la marca para Google Imágenes: se listan en el home y en la página del kit de marca
const IMAGENES_MARCA = [
  { loc: "/miiles-logo.png", title: "Logo de Miiles", caption: "Ícono de Miiles, herramientas con IA para creadores" },
  { loc: "/miiles-logotipo.png", title: "Logotipo de Miiles", caption: "Logotipo de Miiles en negro" },
  { loc: "/miiles-logo-completo.png", title: "Logo completo de Miiles", caption: "Estrella y logotipo de Miiles" },
  { loc: "/og-miiles.png", title: "Miiles: herramientas con IA para creadores", caption: "Logo y lema de Miiles" },
  { loc: "/logotipo.svg", title: "Logotipo de Miiles (SVG)", caption: "Logotipo vectorial de Miiles" },
];
const imagenes = (lista) =>
  lista.map((i) => `    <image:image>\n      <image:loc>${SITE}${i.loc}</image:loc>\n      <image:title>${i.title}</image:title>\n      <image:caption>${i.caption}</image:caption>\n    </image:image>`).join("\n");

const entry = (paths, lastmod, imgs = []) => {
  const alt = [...Object.entries(paths), ["x-default", paths.es]]
    .map(([lang, p]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE}${p}"/>`)
    .join("\n");
  return Object.values(paths)
    .map((p) => `  <url>\n    <loc>${SITE}${p}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ""}${alt}${imgs.length ? `\n${imagenes(imgs)}` : ""}\n  </url>`)
    .join("\n");
};

const urls = [
  // El blog solo existe en español e inglés; el resto de las páginas, en los cuatro idiomas
  ...PAGES.map((p) => entry(p === "blog" ? { es: "/es/blog", en: "/en/blog" } : { es: `/es/${p}`, en: `/en/${p}`, pt: `/pt/${p}`, fr: `/fr/${p}` }, undefined, p === "" || p === "marca" ? IMAGENES_MARCA : [])),
  ...posts.map((p) => entry({ es: `/es/blog/${p.es.slug}`, en: `/en/blog/${p.en.slug}` }, p.date)),
  // Biblioteca de animaciones: español e inglés
  entry({ es: "/es/animaciones", en: "/en/animations" }),
  ...animaciones.map((g) => entry({ es: `/es/animaciones/${g.slug}`, en: `/en/animations/${g.en.slug}` })),
  ...docs.map((doc) => entry(Object.fromEntries(["es", "en", "pt", "fr"].map((lang) => [lang, `/${lang}/docs/${doc.slug}`])), doc.updatedAt)),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(root, "public/sitemap.xml"), xml);
console.log(`sitemap.xml: ${(xml.match(/<url>/g) || []).length} URLs`);
