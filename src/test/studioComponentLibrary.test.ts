import { describe, expect, it } from "vitest";
import { STUDIO_COMPONENTS } from "@/lib/studioComponents";
import { filterComponentLibrary } from "@/lib/studioComponentLibrary";

describe("component workspace library", () => {
  it("Todo includes every available resource", () => {
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "", "all")).toHaveLength(90);
  });
  it("searches names without accents or case sensitivity", () => {
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "PANTALLA DIVIDIDA", "all").map(c => c.slug)).toContain("escena-split-suave");
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "galeria", "all").length).toBeGreaterThan(0);
  });
  it("Escenas shows only scenes including Pantalla dividida · Suave", () => {
    const items = filterComponentLibrary(STUDIO_COMPONENTS, "", "scenes");
    expect(items).toHaveLength(9);
    expect(items.every(c => c.category === "Escena")).toBe(true);
    expect(items.map(c => c.slug)).toContain("escena-split-suave");
  });
  it("combines category filters with name search", () => {
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "circular", "Carrusel").map(c => c.slug)).toEqual(["carrusel-circular"]);
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "no-existing-resource", "all")).toEqual([]);
  });
});
