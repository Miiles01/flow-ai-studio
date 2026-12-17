// Auditoría completa de una plantilla en el constructor. Pegar en javascript_tool (o consola) estando en
// /constructor?plantilla=N con el panel lateral cerrado. Recorre cada sección en 3 puntos (entrando, arriba y al final)
// y revisa:
//  - desfase: la sección del iframe no está donde debe (causa duplicados y cortes) — salta bloques de adentro y «Se revela»
//  - ocultos: textos o imágenes de la sección que se ven en pantalla pero siguen invisibles (animación trabada)
//  - rotas: imágenes que no cargaron
//  - vacia: la sección mide casi nada o no tiene nada visible
//  - tapa: algo fijo de pantalla completa visible (loader, intro, menú) encima de la sección
// Devuelve { n, secciones, pruebas, problemas: [...] } (problemas vacío = bien).
await (async () => {
  const w = (t) => new Promise((r) => setTimeout(r, t));
  await w(9000);
  const n = new URLSearchParams(location.search).get("plantilla");
  const c = document.querySelector("[data-hoja]")?.parentElement;
  if (!c) return { n, error: "no hay secciones en el lienzo" };
  const hs = [...document.querySelectorAll("[data-hoja]")];
  const problemas = [];
  let pruebas = 0;
  const vivaEsperada = (h) => !!h.querySelector("img") || !!h.querySelector("iframe"); const opEfectiva = (win, el, hasta) => { let o = 1; for (let x = el; x && x !== hasta; x = x.parentElement) { const cs = win.getComputedStyle(x); if (cs.visibility === "hidden" || cs.display === "none") return 0; o *= parseFloat(cs.opacity); } return o; };
  for (const h of hs) {
    const k = h.dataset.hoja;
    if (h.offsetHeight < 60) problemas.push(`hoja ${k}: mide ${h.offsetHeight}px`);
    for (const [paso, extra] of [-Math.round(c.clientHeight * 0.4), 0, Math.max(0, h.offsetHeight - c.clientHeight)].entries()) {
      c.scrollTop = Math.max(0, h.offsetTop + extra);
      await w(900); for (let i = 0; i < 16 && !h.querySelector("iframe[data-top]") && vivaEsperada(h); i++) await w(500);
      const f = h.querySelector("iframe");
      if (!f) continue;
      const win = f.contentWindow, d = f.contentDocument;
      let s = d?.querySelector(f.dataset.sel);
      if (!s) { problemas.push(`hoja ${k}: no encuentra ${f.dataset.sel}`); continue; }
      if (s.parentElement?.classList.contains("pin-spacer")) s = s.parentElement;
      pruebas++;
      const esc = Number(f.dataset.escala) || 1;
      const cr = c.getBoundingClientRect(), hr = h.getBoundingClientRect();
      const vid = f.closest("[data-ventana]").getBoundingClientRect().top - cr.top;
      // 1) desfase (solo secciones completas y sin «Se revela»)
      const interna = !(/^(SECTION|HEADER|FOOTER|MAIN)$/.test(s.tagName) || /^(MAIN|BODY)$/.test(s.parentElement.tagName));
      if (!interna && !h.hasAttribute("data-revela") && win.getComputedStyle(s).position !== "fixed") {
        const err = Math.abs(vid + s.getBoundingClientRect().top * esc - (hr.top - cr.top));
        if (err > 25) problemas.push(`hoja ${k}: desfase ${Math.round(err)}px (scroll ${c.scrollTop})`);
      }
      // Zona de la sección que se ve ahora en el lienzo, en px del iframe.
      const visArriba = Math.max(0, (cr.top - hr.top) / esc), visAbajo = Math.min(h.offsetHeight, (cr.bottom - hr.top)) / esc;
      const enVista = (el) => { const r = el.getBoundingClientRect(); const top = r.top - s.getBoundingClientRect().top; return r.width > 4 && r.height > 4 && top + r.height > visArriba && top < visAbajo; };
      // 2) ocultos y 3) rotas
      const cosas = [...s.querySelectorAll("h1,h2,h3,p,img,video,picture,svg")].filter(enVista);
      const rotaConOtra = (el) => { if (!/IMG|VIDEO|PICTURE/.test(el.tagName)) return false; for (let g = el.parentElement, i = 0; g && i < 3; g = g.parentElement, i++) { const sib = [...g.parentElement?.children ?? []].filter((x) => x !== g); if ([...(g.parentElement?.querySelectorAll("img,video") ?? [])].some((x) => x !== el && opEfectiva(win, x, d.body) > 0.5)) return true; void sib; } return false; };       const invisibles = () => cosas.filter((el) => opEfectiva(win, el, d.body) < 0.08 && (el.textContent?.trim() || /IMG|VIDEO|PICTURE/.test(el.tagName)) && !rotaConOtra(el));
      let ocultos = invisibles();
      // Muchas cosas entran con animación escalonada: si hay invisibles, se espera y se vuelve a medir antes de marcarlo.
      if (ocultos.length >= 3 && paso === 2) { await w(2500); ocultos = invisibles(); }
      if (ocultos.length >= 3 && ocultos.length / Math.max(1, cosas.length) > 0.4 && paso === 2) problemas.push(`hoja ${k}: ${ocultos.length}/${cosas.length} cosas invisibles en vista`);
      const rotas = [...s.querySelectorAll("img")].filter((im) => im.complete && im.naturalWidth === 0 && enVista(im) && im.getAttribute("src"));
      if (rotas.length) problemas.push(`hoja ${k}: ${rotas.length} imagen(es) rota(s): ${rotas.slice(0, 2).map((x) => x.getAttribute("src")).join(", ")}`);
      // 4) vacía
      if (extra === 0 && cosas.length === 0 && !s.innerText.trim()) problemas.push(`hoja ${k}: sin nada visible`);
      // 5) algo fijo de pantalla completa visible encima
      const tapa = [...d.querySelectorAll("body *")].find((el) => { const cs = win.getComputedStyle(el); if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.1) return false; const r = el.getBoundingClientRect(); return r.width > win.innerWidth * 0.9 && r.height > win.innerHeight * 0.9 && !s.contains(el) && !el.contains(s); });
      if (tapa) problemas.push(`hoja ${k}: algo fijo tapa la pantalla (${tapa.tagName}.${String(tapa.className).split(" ")[0]})`);
    }
  }
  return { n, secciones: hs.length, pruebas, problemas: [...new Set(problemas)] };
})()
