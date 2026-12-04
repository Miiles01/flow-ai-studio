import LogosRotativos from "@/components/LogosRotativos";

// «Elegido por» de Clínicas y Agentes: 3 logos que van cambiando
const BrandCarousel = () => (
  <div className="w-full">
    <h4 className="text-center text-xs font-light text-black/80 dark:text-white/85 mb-6 md:mb-8 tracking-widest">
      Elegido por
    </h4>
    <div className="px-[8%] md:px-[22%]">
      {/* 3 logos que cambian a los 3 siguientes (antes era un carrusel que se trababa) */}
      <LogosRotativos imgClassName="dark:[filter:invert(1)_brightness(1.8)]" />
    </div>
  </div>
);

export default BrandCarousel;
