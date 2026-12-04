import brand1 from "@/assets/miiles/brands/brand1.svg";
import brand2 from "@/assets/miiles/brands/brand2.svg";
import brand3 from "@/assets/miiles/brands/brand3.svg";
import brand4 from "@/assets/miiles/brands/brand4.svg";
import brand5 from "@/assets/miiles/brands/brand5.svg";
import brand6 from "@/assets/miiles/brands/brand6.svg";
import anthropic from "@/assets/miiles/brands/anthropic.svg";

// Logos del carrusel "Elegido por". Todos miden lo mismo de alto y usan el mismo gris.
export const brandLogos = [
  brand1,
  brand2,
  brand3,
  brand4,
  brand5,
  brand6,
  anthropic,
];

// Escala óptica de cada logo: todos miden lo mismo de alto, pero los de letra gruesa que
// llenan todo su alto (TikTok, Zapp, Fiverr) o muy anchos (Anthropic) se veían más grandes.
// Con esto se ven parejos junto a los de letra delgada (Empower, Erpxtender, Beespeaker).
export const brandLogoScale: Record<string, number> = {
  [brand1]: 0.7,    // TikTok
  [brand2]: 1,      // Empower
  [brand3]: 1,      // Erpxtender
  [brand4]: 1.05,   // Beespeaker
  [brand5]: 0.72,   // Zapp
  [brand6]: 0.84,   // Fiverr
  [anthropic]: 0.64,
};
