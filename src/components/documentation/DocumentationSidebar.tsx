import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { langOf } from "@/i18n";
import {
  DOCUMENTATION_CATEGORY_ORDER,
  documentationArticles,
  documentationPath,
  type DocumentationCategory,
} from "@/lib/documentation";

export function DocumentationSidebar({ activeSlug }: { activeSlug?: string }) {
  const { t } = useTranslation();
  const { lang: rawLang } = useParams();
  const lang = langOf(rawLang);
  const articles = documentationArticles(lang);

  return (
    <nav aria-label={t("documentation.navigation")} className="space-y-7">
      {DOCUMENTATION_CATEGORY_ORDER.map((category) => {
        const categoryArticles = articles.filter((article) => article.category === category);
        if (!categoryArticles.length) return null;
        return (
          <div key={category}>
            <p className="text-sm font-normal text-black">{t(`documentation.categories.${category}.title`)}</p>
            <ul className="mt-2 space-y-1">
              {categoryArticles.map((article) => (
                <li key={article.slug}>
                  <Link
                    to={documentationPath(article.slug, lang)}
                    aria-current={activeSlug === article.slug ? "page" : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm font-light leading-snug transition-colors ${
                      activeSlug === article.slug ? "bg-miiles-blue-light text-miiles-blue" : "text-miiles-gray-400 hover:bg-miiles-gray-50 hover:text-black"
                    }`}
                  >
                    {article.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function DocumentationMobileNavigation({ activeSlug }: { activeSlug?: string }) {
  const { t } = useTranslation();
  return (
    <details className="rounded-2xl border border-miiles-gray-200 bg-miiles-gray-50 p-4 lg:hidden">
      <summary className="cursor-pointer text-sm font-normal text-black">{t("documentation.browse")}</summary>
      <div className="mt-5 max-h-[60vh] overflow-y-auto pr-1">
        <DocumentationSidebar activeSlug={activeSlug} />
      </div>
    </details>
  );
}

export function DocumentationCategoryTitle({ category }: { category: DocumentationCategory }) {
  const { t } = useTranslation();
  return <>{t(`documentation.categories.${category}.title`)}</>;
}
