import { describe, expect, it } from "vitest";
import { readdirSync } from "fs";
import { join } from "path";
import { SUPPORTED_LANGS } from "@/i18n";
import {
  DOCUMENTATION_ARTICLE_ORDER,
  DOCUMENTATION_CATEGORY_ORDER,
  documentationArticles,
  normalizeDocumentationSearch,
  searchDocumentation,
} from "@/lib/documentation";

describe("Documentación", () => {
  for (const lang of SUPPORTED_LANGS) {
    it(`${lang}: contiene todos los artículos en el orden editorial`, () => {
      expect(documentationArticles(lang).map((article) => article.slug)).toEqual([...DOCUMENTATION_ARTICLE_ORDER]);
      const files = readdirSync(join(__dirname, `../locales/${lang}/documentation`)).filter((file) => file.endsWith(".json"));
      expect(files.sort()).toEqual([...DOCUMENTATION_ARTICLE_ORDER].map((slug) => `${slug}.json`).sort());
    });

    it(`${lang}: cada artículo tiene metadatos y bloques válidos`, () => {
      for (const article of documentationArticles(lang)) {
        expect(article.title.length).toBeGreaterThan(5);
        expect(article.description.length).toBeGreaterThan(20);
        expect(article.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(DOCUMENTATION_CATEGORY_ORDER).toContain(article.category);
        expect(article.blocks.length).toBeGreaterThan(3);
        expect(article.slug).toMatch(/^[a-z0-9-]+$/);
      }
    });

    it(`${lang}: conserva la estructura de bloques del original español`, () => {
      const spanish = documentationArticles("es");
      for (const article of documentationArticles(lang)) {
        const original = spanish.find((item) => item.slug === article.slug);
        expect(article.blocks.map((block) => block.type)).toEqual(original?.blocks.map((block) => block.type));
      }
    });

    it(`${lang}: todos los enlaces internos de documentación resuelven`, () => {
      const slugs = new Set<string>(DOCUMENTATION_ARTICLE_ORDER);
      for (const article of documentationArticles(lang)) {
        const text = JSON.stringify(article.blocks);
        for (const match of text.matchAll(/\]\(\/docs\/([a-z0-9-]+)\)/g)) {
          expect(slugs.has(match[1])).toBe(true);
        }
      }
    });
  }

  it("busca sin distinguir acentos ni mayúsculas", () => {
    const articles = documentationArticles("es");
    const withAccents = searchDocumentation(articles, "PUBLICACIÓN");
    const withoutAccents = searchDocumentation(articles, "publicacion");
    expect(withAccents.map((article) => article.slug)).toEqual(withoutAccents.map((article) => article.slug));
    expect(withoutAccents.some((article) => article.slug === "publicar-y-compartir")).toBe(true);
    expect(normalizeDocumentationSearch("  Conexión ")).toBe("conexion");
  });

  it("una búsqueda sin coincidencias devuelve una lista vacía", () => {
    expect(searchDocumentation(documentationArticles("es"), "tema-que-no-existe-xyz")).toEqual([]);
  });
});
