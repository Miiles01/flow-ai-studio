import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLocalePath } from "@/hooks/useLocalePath";
import ScaleSlider from "@/components/landing/ScaleSlider";

// themed: sigue el modo oscuro de la app (solo en Home, Precios y Afiliados; el resto de las
// páginas públicas todavía son claras y no deben quedar con el pie oscuro)
// variant="creator": pie de la creadora. Queda fijo detrás y la página se desliza hacia arriba
// descubriéndolo (como en wearemiiles.com/ugc-v25), con el degradado de cielo a crema.
const LandingFooter = ({
  themed = false,
  variant = "miiles",
  footId = "pie-creador",
}: {
  themed?: boolean;
  variant?: "miiles" | "creator";
  footId?: string;
}) => {
  const { t } = useTranslation();
  const localePath = useLocalePath();
  const d = (cls: string) => (themed ? ` ${cls}` : "");

  if (variant === "creator") {
    // Canales de contacto (estilo V25: cuadrito de color con ícono, nombre, dato y flecha)
    const canales = [
      { nombre: "WhatsApp", dato: "+52 55 0000 0000", href: "https://wa.me/525500000000", color: "#7B8CFF", icono: "M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.3A8.4 8.4 0 1 1 21 11.5z" },
      { nombre: "Correo", dato: "hola@tunombre.com", href: "mailto:hola@tunombre.com", color: "#C58CFF", icono: "M4 6h16v12H4zM4 7l8 6 8-6" },
      { nombre: "Instagram", dato: "@laura.ugc", href: "https://www.instagram.com/", color: "#9FD8FF", icono: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM17.3 6.7h.01" },
      { nombre: "TikTok", dato: "@laura.ugc", href: "https://www.tiktok.com/", color: "#FCB5B9", icono: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.3 5 4.5" },
    ];
    const fotos = [
      "foto-1", "patron-1", "intro-1", "foto-2", "extra-flores", "patron-2", "sobre-mi-laura",
      "foto-3", "patron-3", "extra-laura-flores", "foto-5", "patron-4", "intro-3", "extra-edificio",
    ].map((n) => `/laura/slider/${n}.webp`);
    return (
      <footer
        id={footId}
        className="footer-creador relative z-0 w-full overflow-hidden bg-[linear-gradient(180deg,#FEFDFB_0%,#FEF5F0_100%)] text-black dark:bg-none dark:bg-[#0E0E10] dark:text-white"
      >
        <div className="footer-creador-in w-full will-change-transform">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 pt-24 md:grid-cols-[1fr_1.1fr] md:gap-20 md:px-10 md:pt-20">
            <div>
              <h2 className="no-split text-5xl font-normal leading-[1] tracking-[-0.035em] text-black [text-wrap:balance] dark:text-white md:text-7xl">
                Vamos a{" "}
                <span style={{ fontFamily: "'Welth Catritz', serif", fontStyle: "italic", paddingRight: "0.08em" }}>colaborar</span>
              </h2>
              <p className="mt-6 max-w-md text-base font-light leading-relaxed text-black/65 [text-wrap:pretty] dark:text-white/65 md:text-lg">
                ¿Tu marca necesita su próximo video? Cuéntame la idea y te contesto con propuesta y tiempos.
              </p>
              <p className="mt-8 text-xs font-light text-black/45 dark:text-white/45">© {new Date().getFullYear()} Laura · Creadora de contenido UGC</p>
            </div>

            <div className="flex flex-col gap-2 self-end">
              {canales.map((c) => (
                <a
                  key={c.nombre}
                  href={c.href}
                  target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="group flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-black/[0.04] dark:hover:bg-white/5"
                >
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-black dark:text-white" aria-hidden="true"><path d={c.icono} /></svg>
                  <span className="text-2xl font-normal tracking-[-0.02em] md:text-3xl">{c.nombre}</span>
                  <span className="ml-auto hidden text-sm font-light text-black/50 dark:text-white/50 sm:block">{c.dato}</span>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </a>
              ))}
            </div>
          </div>

          {/* Fotos que crecen y se deslizan solas (scale slider de la V25). En compu su alto se
              limita para que todo el footer quepa en la pantalla (va fijo detrás de la página). */}
          <style>{`@media (min-width:768px){#${footId} .footer-slider{height:min(30vw,40vh)}}`}</style>
          <ScaleSlider images={fotos} className="footer-slider mt-10 h-[56vw] md:mt-14" minScale={0.28} autoplay={0.0014} />
        </div>
      </footer>
    );
  }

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
        <img src="/logotipo.svg" alt="miiles" className={`w-full h-auto object-contain object-center block mx-auto${d("dark:invert")}`} />
      </div>
    </footer>
  );
};

export default LandingFooter;
