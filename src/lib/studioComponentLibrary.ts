import { StudioComponent } from "@/lib/studioComponents";

export type LibraryFilter = "all" | "animations" | "components" | "scenes" | string;

export function componentKind(c: StudioComponent): "scene" | "component" | "animation" {
  return c.category === "Escena" ? "scene" : c.category === "Elemento" ? "component" : "animation";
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