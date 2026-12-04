// Build aparte de la plantilla UGC V26 (Laura) para wearemiiles.com/ugc-v26/ — NO es miiles.app.
// Uso: npx vite build --config vite.ugc26.config.ts  → dist-ugc26/
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// Las imágenes de la plantilla se llaman con rutas absolutas (/laura/…, /ugc-cards/…,
// /scroll-crear/…). En wearemiiles viven dentro de /ugc-v26/, así que se les antepone.
const rutasPlantilla = (): Plugin => ({
  name: "rutas-ugc-v26",
  enforce: "pre",
  transform(code, id) {
    if (!/\/src\/.*\.(tsx?|css)$/.test(id)) return null;
    const out = code.replace(/(["'`(])\/(laura|ugc-cards|scroll-crear)\//g, "$1/ugc-v26/$2/");
    return out === code ? null : { code: out, map: null };
  },
});

export default defineConfig({
  base: "/ugc-v26/",
  publicDir: false,
  plugins: [rutasPlantilla(), react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  build: {
    outDir: "dist-ugc26",
    emptyOutDir: true,
    rollupOptions: { input: path.resolve(__dirname, "ugc26.html") },
  },
});
