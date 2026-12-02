import { StudioComponent } from "@/lib/studioComponents";

export type LibraryFilter = "all" | "animations" | "components" | "scenes" | string;

// «Escena» es un tipo de recurso (parte de un Reel), no una categoría: se reconoce por su slug.
export const isScene = (c: StudioComponent) => c.slug.startsWith("escena-");

export function componentKind(c: StudioComponent): "scene" | "component" | "animation" {
  return isScene(c) ? "scene" : c.category === "Elemento" ? "component" : "animation";
}

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function filterComponentLibrary(items: StudioComponent[], query: string, filter: LibraryFilter) {
  return items.filter(c => {
    const matches = filter === "all"
      || (filter === "scenes" && componentKind(c) === "scene")
      || (filter === "animations" && componentKind(c) === "animation")
      || (filter === "components" && componentKind(c) !== "scene")
      || c.category === filter;
    return matches && normalize(c.title).includes(normalize(query));
  });
}