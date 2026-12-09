import { SUPPORTED_LANGS, type Lang } from "@/i18n";

export const DOCUMENTATION_SITE_URL = "https://miiles.app";

export type DocumentationAudience = "creators" | "developers";
export type DocumentationCategory =
  | "getting-started"
  | "pages"
  | "studio"
  | "account"
  | "integrations"
  | "mcp-reference"
  | "troubleshooting";

export type DocumentationInlineBlock = {
  type: "p" | "h2" | "h3";
  text: string;
};
export type DocumentationListBlock = { type: "ul" | "ol"; items: string[] };
export type DocumentationCodeBlock = { type: "code"; language?: string; text: string };
export type DocumentationCalloutBlock = {
  type: "note" | "warning";
  title: string;
  text: string;
};
// Paso visible de una guía con captura; image es una clave de documentationImages.
export type DocumentationStepBlock = { type: "step"; title: string; text: string; image?: string; alt?: string; promptIntro?: string; prompts?: { title: string; text: string }[] };
// Caso o error que se muestra cerrado y se despliega al tocarlo.
export type DocumentationDetailsBlock = { type: "details"; title: string; text: string; image?: string; alt?: string };
export type DocumentationBlock =
  | DocumentationStepBlock
  | DocumentationDetailsBlock
  | DocumentationInlineBlock
  | DocumentationListBlock
  | DocumentationCodeBlock
  | DocumentationCalloutBlock;

export type DocumentationArticle = {
  slug: string;
  audience: DocumentationAudience;
  category: DocumentationCategory;
  title: string;
  description: string;
  updatedAt: string;
  blocks: DocumentationBlock[];
};

export const DOCUMENTATION_CATEGORY_ORDER: DocumentationCategory[] = [
  "getting-started",
  "pages",
  "studio",
  "account",
  "integrations",
  "mcp-reference",
  "troubleshooting",
];

// El orden es editorial y los slugs se comparten entre idiomas para conservar el artículo al cambiar de lengua.
export const DOCUMENTATION_ARTICLE_ORDER = [
  "primeros-pasos",
  "crear-una-pagina",
  "editar-y-guardar",
  "publicar-y-compartir",
  "studio-y-componentes",
  "cuenta-y-planes",
  "conectar-mcp",
  "instalar-miiles-en-claude",
  "como-funciona-mcp",
  "oauth-y-permisos",
  "herramientas-mcp",
  "ciclo-de-una-pagina-mcp",
  "solucion-de-problemas-mcp",
] as const;

const modules = import.meta.glob("../locales/*/documentation/*.json", { eager: true }) as Record<
  string,
  { default: DocumentationArticle }
>;

const articlesByLang = Object.fromEntries(SUPPORTED_LANGS.map((lang) => [lang, {}])) as Record<
  Lang,
  Record<string, DocumentationArticle>
>;

for (const [path, module] of Object.entries(modules)) {
  const match = path.match(/\.\.\/locales\/(es|en|pt|fr)\/documentation\/([\w-]+)\.json$/);
  if (!match) continue;
  const [, lang, slug] = match;
  articlesByLang[lang as Lang][slug] = module.default;
}

export function documentationArticles(lang: Lang): DocumentationArticle[] {
  const articles = articlesByLang[lang];
  return DOCUMENTATION_ARTICLE_ORDER.map((slug) => articles[slug]).filter(Boolean);
}

export function documentationArticle(lang: Lang, slug: string): DocumentationArticle | undefined {
  return articlesByLang[lang][slug];
}

export function documentationPath(slug: string, lang: Lang): string {
  return `/${lang}/docs/${slug}`;
}

export function documentationAlternates(slug?: string) {
  return [
    ...SUPPORTED_LANGS.map((lang) => ({
      hreflang: lang,
      href: `${DOCUMENTATION_SITE_URL}/${lang}/docs${slug ? `/${slug}` : ""}`,
    })),
    {
      hreflang: "x-default",
      href: `${DOCUMENTATION_SITE_URL}/es/docs${slug ? `/${slug}` : ""}`,
    },
  ];
}

export function documentationBlockText(block: DocumentationBlock): string {
  if ("items" in block) return block.items.join(" ");
  if (block.type === "step") return `${block.title} ${block.text} ${block.promptIntro || ""} ${(block.prompts || []).map(prompt => `${prompt.title} ${prompt.text}`).join(" ")}`;
  if (block.type === "note" || block.type === "warning" || block.type === "details") return `${block.title} ${block.text}`;
  return block.text;
}

export function normalizeDocumentationSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
}

export function searchDocumentation(articles: DocumentationArticle[], query: string): DocumentationArticle[] {
  const needle = normalizeDocumentationSearch(query);
  if (!needle) return articles;
  return articles.filter((article) =>
    normalizeDocumentationSearch(
      [article.title, article.description, ...article.blocks.map(documentationBlockText)].join(" "),
    ).includes(needle),
  );
}

export function documentationHeadings(article: DocumentationArticle) {
  return article.blocks.flatMap((block, index) =>
    block.type === "h2" ? [{ id: `seccion-${index + 1}`, text: block.text }] : [],
  );
}
