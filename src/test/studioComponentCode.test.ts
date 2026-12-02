import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import data from "@/data/studio-components.json";

describe("código de Componentes", () => {
  it("cada recurso tiene su código servido desde la app", () => {
    const missing = (data as { code_url: string }[])
      .map((c) => c.code_url.split("/").pop())
      .filter((f) => !existsSync(`public/studio-code/${f}`));
    expect(missing).toEqual([]);
  });
});
