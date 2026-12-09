// Capturas de las guías de Documentación, guardadas en el CDN; los artículos las nombran por clave.
const pointers = import.meta.glob("../assets/docs/**/*.asset.json", { eager: true }) as Record<string, { default: { url: string } }>;

export const DOCUMENTATION_IMAGES: Record<string, string> = Object.fromEntries(
  Object.entries(pointers).map(([path, mod]) => [
    path.replace(/^\.\.\/assets\/docs\//, "").replace(/\.png\.asset\.json$/, ""),
    mod.default.url,
  ]),
);

export const documentationImage = (key?: string) => (key ? DOCUMENTATION_IMAGES[key] : undefined);
