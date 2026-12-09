import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import seoPages from "../../vite-plugin-seo-pages";

const salidas: string[] = [];
const idiomas = ["es", "en", "pt", "fr"] as const;
const rutas = [
  { ruta: "privacidad", clave: "privacy" },
  { ruta: "terminos", clave: "terms" },
] as const;

const escapar = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const plantilla = `<!doctype html>
<html lang="es"><head>
<title>Miiles</title>
<meta name="description" content="" />
<link rel="canonical" href="https://miiles.app/" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://miiles.app/" />
<meta property="og:title" content="Miiles" />
<meta property="og:description" content="" />
<meta property="og:locale" content="es_MX" />
<meta name="twitter:title" content="Miiles" />
<meta name="twitter:description" content="" />
</head><body><div id="root"></div><script type="module" src="/assets/index.js"></script></body></html>`;

afterEach(() => {
  for (const salida of salidas.splice(0)) fs.rmSync(salida, { recursive: true, force: true });
});

describe("HTML inicial de las páginas legales", () => {
  it("incluye todas las traducciones en los cuatro idiomas y en las rutas sin idioma", () => {
    const salida = fs.mkdtempSync(path.join(os.tmpdir(), "miiles-seo-legal-"));
    salidas.push(salida);
    fs.writeFileSync(path.join(salida, "index.html"), plantilla);

    const plugin = seoPages();
    if (typeof plugin.configResolved !== "function" || typeof plugin.closeBundle !== "function") {
      throw new Error("El plugin debe exponer configResolved y closeBundle");
    }
    plugin.configResolved({ root: process.cwd(), build: { outDir: salida } } as never);
    (plugin.closeBundle as unknown as () => void)();

    for (const idioma of idiomas) {
      const traducciones = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/locales", idioma, "legal.json"), "utf8"));
      for (const { ruta, clave } of rutas) {
        const archivo = path.join(salida, idioma, ruta, "index.html");
        const html = fs.readFileSync(archivo, "utf8");
        const raiz = html.match(/<div id="root">([\s\S]*?)<\/div>/)?.[1];
        expect(raiz, `${idioma}/${ruta} debe tener contenido inicial`).toBeTruthy();
        expect(raiz).toContain("<h1>");
        expect(raiz).toContain("<h2>");
        expect(raiz).toContain("<p>");
        expect(raiz).toContain("<ul>");

        for (const texto of Object.values(traducciones[clave]) as string[]) {
          expect(raiz, `${idioma}/${ruta} debe incluir ${texto}`).toContain(escapar(texto));
        }

        expect(fs.readFileSync(path.join(salida, idioma, `${ruta}.html`), "utf8")).toBe(html);
        if (idioma === "es") {
          expect(fs.readFileSync(path.join(salida, ruta, "index.html"), "utf8")).toBe(html);
          expect(fs.readFileSync(path.join(salida, `${ruta}.html`), "utf8")).toBe(html);
        }
      }
    }
  });
});
