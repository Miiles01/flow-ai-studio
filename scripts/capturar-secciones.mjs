#!/usr/bin/env node
/*
  Parte plantillas en secciones para el constructor.
  Abre cada plantilla (servida por el dev server en /constructor-demo/plantillas/ugc-vN/index.html) en Chrome sin
  ventana, la recorre para que se disparen sus animaciones, encuentra sus secciones grandes y saca una captura de
  cada una (1440×900). Deja:
    - public/constructor-demo/secciones/vNN-XX.jpg
    - scripts/secciones-generadas.json  (id, plantilla, n, tipo, titulo, img, alto, selector)
  Uso: node scripts/capturar-secciones.mjs 5203 2 3 4 ...
*/
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const [puerto, ...nums] = process.argv.slice(2);
const CHROME = join(homedir(), "Library/Caches/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-mac-arm64/chrome-headless-shell");
const SALIDA = "public/constructor-demo/secciones";
const NOMBRES = Object.fromEntries(JSON.parse(readFileSync("src/data/studio-templates.json", "utf8")).map((t) => [String(t.template_number), t.title]));
mkdirSync(SALIDA, { recursive: true });

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ["--headless", "--remote-debugging-port=9333", "--window-size=1440,900", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
await esperar(1500);

const info = await (await fetch("http://127.0.0.1:9333/json/version")).json();
const ws = new WebSocket(info.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pendientes = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); }
});
const cdp = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pendientes.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });

const { result: { targetId } } = await cdp("Target.createTarget", { url: "about:blank" });
const { result: { sessionId } } = await cdp("Target.attachToTarget", { targetId, flatten: true });
const s = (m, p) => cdp(m, p, sessionId);
await s("Page.enable");
await s("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
const evaluar = async (expr) => (await s("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;

// Encuentra las secciones: baja por contenedores de un solo hijo grande y toma sus hijos grandes, en orden.
const DETECTAR = `(() => {
  const alto = (el) => el.getBoundingClientRect().height;
  const visible = (el) => { const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && cs.position !== "fixed"; };
  // Plantillas con ScrollSmoother: el contenido vive en #smooth-content (dentro de un envoltorio fijo).
  let cont = document.querySelector("#smooth-content") || document.body;
  for (let i = 0; i < 6; i++) {
    const hijos = [...cont.children].filter((c) => visible(c) && alto(c) > 200);
    if (hijos.length === 1) cont = hijos[0]; else break;
  }
  const ruta = (el) => {
    if (el.id && document.querySelectorAll("#" + CSS.escape(el.id)).length === 1) return "#" + CSS.escape(el.id);
    const partes = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.id && document.querySelectorAll("#" + CSS.escape(n.id)).length === 1) { partes.unshift("#" + CSS.escape(n.id)); return partes.join(" > "); }
      const i = [...n.parentElement.children].indexOf(n) + 1;
      partes.unshift(n.tagName.toLowerCase() + ":nth-child(" + i + ")");
    }
    return "body > " + partes.join(" > ");
  };
  const tipo = (el, k) => {
    if (k === 0) return "Portada";
    const t = ((el.id || "") + " " + (el.className?.baseVal ?? el.className ?? "") + " " + (el.querySelector("h1,h2,h3")?.textContent || "")).toLowerCase();
    const reglas = [["Preguntas", /faq|pregunta/], ["Testimonios", /testimon|review|rese|opini|dicen|cuentan/], ["Precios", /precio|pauta|price|paquete|tarifa/], ["Marcas", /marca|brand|logo|confia/],
      ["Nichos", /nicho|niche|mundo/], ["Números", /stat|numer|cifra/], ["Contacto", /contact|escrib|footer|hablemos/], ["Sobre mí", /sobre|about|soy |hola/], ["Llamado", /cta|llamado|trabajemos/], ["Trabajos", /trabaj|work|reel|video|galer|proyect|conten/]];
    // Primero el id de la sección (#contacto, #marcas…): manda sobre el texto («Cuéntame de tu marca» es contacto).
    const id = (el.id || "").toLowerCase();
    for (const [nombre, re] of reglas) if (id && re.test(id)) return nombre;
    for (const [nombre, re] of reglas) if (re.test(t)) return nombre;
    return "Trabajos";
  };
  // Un bloque muy largo con varios hijos grandes (por ejemplo un <main> con todas las secciones) se abre en sus hijos.
  const grandes = (el) => [...el.children].filter((c) => visible(c) && alto(c) >= 220 && !/^(script|style|nav)$/i.test(c.tagName));
  // Solo se abre si sus hijos van uno debajo de otro, sin encimarse y sin partes fijas (sticky). Si van lado a lado
  // (columnas de una cuadrícula) o forman una escena (una parte fija y otra que pasa encima), es una sola sección.
  const apilados = (hijos) => hijos.every((c, i) => {
    if (getComputedStyle(c).position === "sticky") return false;
    if (i === 0) return true;
    const a = hijos[i - 1].getBoundingClientRect(), b = c.getBoundingClientRect();
    return b.top >= a.bottom - 40;
  });
  const abrir = (lista, nivel) => lista.flatMap((el) => (nivel < 3 && alto(el) > 1800 && grandes(el).length >= 2 && apilados(grandes(el)) ? abrir(grandes(el), nivel + 1) : [el]));
  return abrir(grandes(cont), 0)
    .map((el, k) => ({ selector: ruta(el), alto: Math.round(alto(el)), top: Math.round(el.getBoundingClientRect().top + scrollY), titulo: (el.querySelector("h1,h2,h3")?.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 70), tipo: tipo(el, k) }));
})()`;

const resultado = [];
for (const n of nums) {
  const url = `http://localhost:${puerto}/constructor-demo/plantillas/ugc-v${n}/index.html`;
  await s("Page.navigate", { url });
  await esperar(3500);
  // Recorre la página para disparar las animaciones con scroll, y vuelve arriba.
  await evaluar(`(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 400) { scrollTo(0, y); dispatchEvent(new Event("scroll")); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); })()`);
  await esperar(800);
  const secciones = (await evaluar(DETECTAR)) ?? [];
  let k = 0;
  for (const sec of secciones.slice(0, 14)) {
    await evaluar(`(async () => { const el = document.querySelector(${JSON.stringify(sec.selector)}); if (el) { scrollTo(0, el.getBoundingClientRect().top + scrollY); dispatchEvent(new Event("scroll")); } await new Promise((r) => setTimeout(r, 1100)); })()`);
    const shot = await s("Page.captureScreenshot", { format: "jpeg", quality: 72 });
    const nombre = `v${String(n).padStart(2, "0")}-${String(k).padStart(2, "0")}.jpg`;
    writeFileSync(join(SALIDA, nombre), Buffer.from(shot.result.data, "base64"));
    resultado.push({ id: `v${n}-${k}`, plantilla: NOMBRES[n] ?? `UGC ${n}`, n: Number(n), tipo: sec.tipo, titulo: sec.titulo || sec.tipo, img: `/constructor-demo/secciones/${nombre}`, alto: Math.min(900, sec.alto), selector: sec.selector });
    k++;
  }
  console.log(`v${n} (${NOMBRES[n]}): ${k} secciones`);
}
const previo = existsSync("scripts/secciones-generadas.json") ? JSON.parse(readFileSync("scripts/secciones-generadas.json", "utf8")) : [];
const juntos = [...previo.filter((x) => !nums.includes(String(x.n))), ...resultado];
writeFileSync("scripts/secciones-generadas.json", JSON.stringify(juntos, null, 1));
ws.close();
chrome.kill();
