import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLocalePath } from "@/hooks/useLocalePath";
import { pickLang } from "@/i18n";

// themed: sigue el modo oscuro de la app (solo en Home, Precios y Afiliados; el resto de las
// páginas públicas todavía son claras y no deben quedar con el pie oscuro)
const LandingFooter = ({ themed = false }: { themed?: boolean }) => {
  const { t, i18n } = useTranslation();
  const localePath = useLocalePath();
  const d = (cls: string) => (themed ? ` ${cls}` : "");
  return (
    <footer className={`pt-24 pb-16 bg-white border-t border-gray-50${d("dark:bg-[#0E0E10] dark:border-white/5")}`}>
      <div className="max-w-7xl mx-auto px-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-20 mb-24">
          {/* Left side */}
          <div className="flex flex-col justify-between h-full min-h-[200px]">
            <h2 className={`text-3xl font-normal leading-tight max-w-xs text-black${d("dark:text-white")}`}>
              {t("home.footer.slogan")}
            </h2>
            <p className="text-[10px] md:text-xs font-light text-gray-400 mt-10 md:mt-0">
              {t("home.footer.copyright")}
            </p>
          </div>

          {/* Right side */}
          <div className="flex gap-20 md:gap-40">
            <div className="space-y-6">
              <h3 className="text-[10px] font-normal text-gray-400 tracking-widest">{t("home.footer.company")}</h3>
              <div className={`flex flex-col gap-4 text-sm font-light text-black${d("dark:text-white")}`}>
                <Link to={localePath("/terminos")} className="hover:opacity-50 transition-opacity">{t("home.footer.terms")}</Link>
                <Link to={localePath("/privacidad")} className="hover:opacity-50 transition-opacity">{t("home.footer.privacy")}</Link>
                <Link to={localePath("/blog")} className="hover:opacity-50 transition-opacity">Blog</Link>
                <Link to={localePath("/docs")} className="hover:opacity-50 transition-opacity">{t("documentation.navLabel")}</Link>
                <Link to={localePath("/marca")} className="hover:opacity-50 transition-opacity">{pickLang({ es: "Kit de marca", en: "Brand kit", pt: "Kit de marca", fr: "Kit de marque" }, i18n.language)}</Link>
              </div>
            </div>
            <div className="space-y-6">
              <h3 className="text-[10px] font-normal text-gray-400 tracking-widest">{t("home.footer.social")}</h3>
              <div className={`flex flex-col gap-4 text-sm font-light text-black${d("dark:text-white")}`}>
                <a href="https://www.instagram.com/miiles.studio/" target="_blank" rel="noopener noreferrer" className="hover:opacity-50 transition-opacity">Instagram</a>
                <a href="https://www.tiktok.com/@miiles.studio" target="_blank" rel="noopener noreferrer" className="hover:opacity-50 transition-opacity">Tiktok</a>
                <a href="https://www.youtube.com/@MiilesAI/shorts" target="_blank" rel="noopener noreferrer" className="hover:opacity-50 transition-opacity">Youtube</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* logotipo grande */}
      <div className="w-full max-w-7xl mx-auto px-4 md:px-10 flex justify-center mt-12">
        <img src="/logotipo.svg" alt="Logo de Miiles" className={`w-full h-auto object-contain object-center block mx-auto${d("dark:invert")}`} />
      </div>
    </footer>
  );
};

export default LandingFooter;
