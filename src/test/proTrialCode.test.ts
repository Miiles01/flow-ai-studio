import { describe, it, expect } from "vitest";
import { normalizeCode } from "@/lib/proTrial";

describe("normalizeCode", () => {
  it.each([
    "20CREATOR26", "20creator26", " 20CREATOR26 ", "20 CREATOR 26", "20-creator-26",
    "20CREATOR26.", "\u200B20CREATOR26\u200B", "2OCREATOR26", "２０CREATOR２６",
  ])("accepts %j as the invitation code", (input) => {
    expect(normalizeCode(input)).toBe("20CREATOR26");
  });
  it("keeps the letter O inside the word", () => {
    expect(normalizeCode("20creator26")).toContain("CREATOR");
  });
  it("does not turn a wrong code into the right one", () => {
    expect(normalizeCode("21CREATOR26")).not.toBe("20CREATOR26");
  });
});
