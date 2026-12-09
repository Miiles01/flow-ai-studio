import sizes from "@/assets/docs/claude-sizes.json";

// Capturas de las guías de Documentación, en WebP desde el CDN; los artículos las nombran por clave.
const pointers = import.meta.glob("../assets/docs/**/*.asset.json", { eager: true }) as Record<string, { default: { url: string } }>;
const SIZES = sizes as Record<string, number[]>;

export const DOCUMENTATION_IMAGES: Record<string, string> = Object.fromEntries(
  Object.entries(pointers).map(([path, mod]) => [
    path.replace(/^\.\.\/assets\/docs\//, "").replace(/\.\w+\.asset\.json$/, ""),
    mod.default.url,
  ]),
);

export const documentationImage = (key?: string) => (key ? DOCUMENTATION_IMAGES[key] : undefined);
export const documentationImageSize = (key?: string) => (key ? SIZES[key.split("/").pop() as string] : undefined);
