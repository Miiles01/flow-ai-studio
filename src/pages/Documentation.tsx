import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LandingNavbar from "@/components/LandingNavbar";
import LandingFooter from "@/components/LandingFooter";
import { DocumentationBlocks } from "@/components/documentation/DocumentationBlocks";
import {
  DocumentationMobileNavigation,
  DocumentationSidebar,
} from "@/components/documentation/DocumentationSidebar";
import { useHeadTags } from "@/hooks/useHeadTags";
import { usePageSeo } from "@/hooks/usePageSeo";
import { LOCALE_OF, langOf } from "@/i18n";
import {
  DOCUMENTATION_CATEGORY_ORDER,
  DOCUMENTATION_SITE_URL,
  documentationAlternates,
  documentationArticle,
  documentationArticles,
  documentationHeadings,
  documentationPath,
  searchDocumentation,
  type DocumentationArticle,
  type DocumentationAudience,
} from "@/lib/documentation";

function DocumentationArticleCard({ article, lang }: { article: DocumentationArticle; lang: ReturnType<typeof langOf> }) {
  return (
    <Link
      to={documentationPath(article.slug, lang)}
      className="group flex h-full flex-col rounded-2xl border border-miiles-gray-200 bg-white p-5 transition-colors hover:bg-miiles-gray-50"
    >
      <span className="flex items-start justify-between gap-4">
        <span className="text-base font-normal leading-snug text-black">{article.title}</span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-miiles-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-black" />
      </span>
      <span className="mt-2 text-sm font-light leading-relaxed text-miiles-gray-400">{article.description}</span>
    </Link>
  );
}

export function DocumentationIndex() {
  const { t } = useTranslation();
  const { lang: rawLang } = useParams();
  const lang = langOf(rawLang);
  const [query, setQuery] = useState("");
  const articles = documentationArticles(lang);
  const filtered = useMemo(() => searchDocumentation(articles, query), [articles, query]);
  const searching = query.trim().length > 0;

  usePageSeo({ title: t("documentation.seoTitle"), description: t("documentation.seoDescription"), robots: "index, follow" });
  useHeadTags({
    canonical: `${DOCUMENTATION_SITE_URL}/${lang}/docs`,
    alternates: documentationAlternates(),
    meta: [
      { attr: "property", key: "og:type", content: "website" },
      { attr: "property", key: "og:url", content: `${DOCUMENTATION_SITE_URL}/${lang}/docs` },
    ],
  }, [lang]);

  const renderCategories = (audience?: DocumentationAudience) => DOCUMENTATION_CATEGORY_ORDER.map((category) => {
    const categoryArticles = filtered.filter((article) => article.category === category && (!audience || article.audience === audience));
    if (!categoryArticles.length) return null;
    return (
      <section key={category} className="space-y-4">
        <div>
          <h3 className="text-xl font-normal text-black">{t(`documentation.categories.${category}.title`)}</h3>
          <p className="mt-1 text-sm font-light text-miiles-gray-400">{t(`documentation.categories.${category}.description`)}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {categoryArticles.map((article) => <DocumentationArticleCard key={article.slug} article={article} lang={lang} />)}
        </div>
      </section>
    );
  });

  return (
    <div className="min-h-screen bg-white text-black" lang={lang}>
      <LandingNavbar />
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-36 md:px-10 md:pt-44">
        <header className="max-w-3xl">
          <h1 className="text-4xl font-normal leading-tight tracking-tight text-black md:text-6xl">{t("documentation.heroTitle")}</h1>
          <p className="mt-5 max-w-2xl text-base font-light leading-relaxed text-miiles-gray-400 md:text-lg">{t("documentation.heroIntro")}</p>
          <label className="relative mt-9 block max-w-2xl">
            <span className="sr-only">{t("documentation.searchLabel")}</span>
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-miiles-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("documentation.searchPlaceholder")}
              className="h-14 w-full rounded-full border border-miiles-gray-200 bg-miiles-gray-50 pl-12 pr-5 text-base font-light text-black outline-none transition-colors placeholder:text-miiles-gray-400 focus:border-miiles-blue focus:bg-white"
            />
          </label>
        </header>

        {!filtered.length && (
          <p className="mt-16 rounded-2xl border border-miiles-gray-200 bg-miiles-gray-50 p-6 text-sm font-light text-miiles-gray-600">
            {t("documentation.searchNoResults")}
          </p>
        )}

        {searching ? (
          <div className="mt-14 space-y-12">{renderCategories()}</div>
        ) : (
          <div className="mt-16 space-y-16">
            {(["creators", "developers"] as DocumentationAudience[]).map((audience) => (
              <section key={audience} className="space-y-8">
                <div className="border-t border-miiles-gray-200 pt-8">
                  <h2 className="text-2xl font-normal text-black md:text-3xl">{t(`documentation.${audience}Title`)}</h2>
                  <p className="mt-2 text-base font-light text-miiles-gray-400">{t(`documentation.${audience}Description`)}</p>
                </div>
                <div className="space-y-10">{renderCategories(audience)}</div>
              </section>
            ))}
          </div>
        )}
      </main>
      <LandingFooter />
    </div>
  );
}

export function DocumentationArticlePage() {
  const { t } = useTranslation();
  const { lang: rawLang, slug = "" } = useParams();
  const lang = langOf(rawLang);
  const article = documentationArticle(lang, slug);
  const articles = documentationArticles(lang);
  const articleIndex = articles.findIndex((item) => item.slug === slug);
  const previous = articleIndex > 0 ? articles[articleIndex - 1] : undefined;
  const next = articleIndex >= 0 ? articles[articleIndex + 1] : undefined;
  const headings = article ? documentationHeadings(article) : [];
  const canonical = `${DOCUMENTATION_SITE_URL}${documentationPath(slug, lang)}`;

  usePageSeo({
    title: article ? `${article.title} · Miiles` : t("documentation.seoTitle"),
    description: article?.description ?? t("documentation.seoDescription"),
    robots: article ? "index, follow" : "noindex, nofollow",
  });
  useHeadTags(article ? {
    canonical,
    alternates: documentationAlternates(slug),
    meta: [
      { attr: "property", key: "og:type", content: "article" },
      { attr: "property", key: "og:url", content: canonical },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: article.title,
      description: article.description,
      dateModified: article.updatedAt,
      inLanguage: LOCALE_OF[lang],
      mainEntityOfPage: canonical,
      author: { "@type": "Organization", name: "Miiles" },
      publisher: { "@type": "Organization", name: "Miiles" },
    },
  } : {}, [lang, slug]);

  if (!article) return <Navigate to={`/${lang}/docs`} replace />;

  return (
    <div className="min-h-screen bg-white text-black" lang={lang}>
      <LandingNavbar />
      <main className="mx-auto max-w-7xl px-6 pb-24 pt-32 md:px-10 md:pt-40">
        <Link to={`/${lang}/docs`} className="inline-flex items-center gap-2 text-sm font-light text-miiles-gray-400 transition-colors hover:text-black">
          <ArrowLeft className="h-4 w-4" />
          {t("documentation.back")}
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-[220px_minmax(0,720px)] xl:grid-cols-[220px_minmax(0,720px)_180px] lg:justify-between">
          <aside className="hidden lg:block">
            <div className="sticky top-28 max-h-[calc(100vh-140px)] overflow-y-auto pr-3">
              <DocumentationSidebar activeSlug={slug} />
            </div>
          </aside>

          <article className="min-w-0">
            <DocumentationMobileNavigation activeSlug={slug} />
            <header className="mt-8 lg:mt-0">
              <p className="text-sm font-normal text-miiles-blue">{t(`documentation.categories.${article.category}.title`)}</p>
              <h1 className="mt-3 text-4xl font-normal leading-tight tracking-tight text-black md:text-5xl">{article.title}</h1>
              <p className="mt-4 text-base font-light leading-relaxed text-miiles-gray-400 md:text-lg">{article.description}</p>
              <p className="mt-5 text-xs font-light text-miiles-gray-400">
                {t("documentation.updated")} {" "}
                <time dateTime={article.updatedAt}>
                  {new Intl.DateTimeFormat(LOCALE_OF[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${article.updatedAt}T00:00:00Z`))}
                </time>
              </p>
            </header>

            <div className="mt-10 border-t border-miiles-gray-200 pt-5">
              <DocumentationBlocks blocks={article.blocks} copyLabel={t("documentation.copy")} copiedLabel={t("documentation.copied")} />
            </div>

            <nav aria-label={t("documentation.navigation")} className="mt-16 grid gap-3 border-t border-miiles-gray-200 pt-8 sm:grid-cols-2">
              {previous ? (
                <Link to={documentationPath(previous.slug, lang)} className="rounded-2xl border border-miiles-gray-200 p-5 transition-colors hover:bg-miiles-gray-50">
                  <span className="flex items-center gap-2 text-xs font-light text-miiles-gray-400"><ArrowLeft className="h-3.5 w-3.5" />{t("documentation.previous")}</span>
                  <span className="mt-2 block text-sm font-normal text-black">{previous.title}</span>
                </Link>
              ) : <span />}
              {next && (
                <Link to={documentationPath(next.slug, lang)} className="rounded-2xl border border-miiles-gray-200 p-5 text-right transition-colors hover:bg-miiles-gray-50 sm:col-start-2">
                  <span className="flex items-center justify-end gap-2 text-xs font-light text-miiles-gray-400">{t("documentation.next")}<ArrowRight className="h-3.5 w-3.5" /></span>
                  <span className="mt-2 block text-sm font-normal text-black">{next.title}</span>
                </Link>
              )}
            </nav>
          </article>

          {headings.length > 0 && (
            <aside className="hidden xl:block">
              <div className="sticky top-28">
                <p className="text-xs font-normal text-black">{t("documentation.onThisPage")}</p>
                <ul className="mt-3 space-y-2 border-l border-miiles-gray-200 pl-4">
                  {headings.map((heading) => (
                    <li key={heading.id}><a href={`#${heading.id}`} className="text-xs font-light leading-relaxed text-miiles-gray-400 transition-colors hover:text-black">{heading.text}</a></li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
