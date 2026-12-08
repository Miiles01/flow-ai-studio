import { describe, expect, it } from "vitest";
import { COMPONENT_CATEGORIES, STUDIO_COMPONENTS } from "@/lib/studioComponents";
import { filterComponentLibrary } from "@/lib/studioComponentLibrary";

describe("component workspace library", () => {
  it("Todo includes every available resource", () => {
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "", "all")).toHaveLength(STUDIO_COMPONENTS.length);
  });
  it("searches names without accents or case sensitivity", () => {
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "PANTALLA DIVIDIDA", "all").map(c => c.slug)).toContain("escena-split-suave");
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "galeria", "all").length).toBeGreaterThan(0);
  });
  it("Escenas shows only scenes including Pantalla dividida · Suave", () => {
    const items = filterComponentLibrary(STUDIO_COMPONENTS, "", "scenes");
    expect(items).toHaveLength(9);
    expect(items.every(c => c.slug.startsWith("escena-"))).toBe(true);
    expect(items.map(c => c.slug)).toContain("escena-split-suave");
  });
  it("Escenas is not a category: every resource sits in a real one", () => {
    const ids = COMPONENT_CATEGORIES.map(c => c.id);
    expect(ids).not.toContain("Escena");
    expect(STUDIO_COMPONENTS.every(c => ids.includes(c.category))).toBe(true);
  });
  it("combines category filters with name search", () => {
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "circular", "Carrusel").map(c => c.slug)).toEqual(["carrusel-circular"]);
    expect(filterComponentLibrary(STUDIO_COMPONENTS, "no-existing-resource", "all")).toEqual([]);
  });
});
