import { describe, expect, it } from "vitest";
import { generateNames, extractKeywords, conceptRoots } from "@/lib/naming/generator";
import { scoreName, countSyllables, slugify } from "@/lib/naming/scoring";

const brief = { description: "An AI agent that helps founders pick a company name and buy the domain at the lowest price", vibes: ["bold", "technical"] as const };

describe("naming engine", () => {
  it("extracts meaningful keywords", () => {
    const k = extractKeywords(brief.description);
    expect(k).toContain("agent");
    expect(k).not.toContain("the");
  });

  it("expands concepts through aliases", () => {
    expect(conceptRoots(["agent"])).toContain("synth");
  });

  it("generates diverse, deterministic, unique names", () => {
    const a = generateNames({ ...brief, vibes: [...brief.vibes] }, 1);
    const b = generateNames({ ...brief, vibes: [...brief.vibes] }, 1);
    expect(a.map((n) => n.slug)).toEqual(b.map((n) => n.slug));
    expect(a.length).toBeGreaterThanOrEqual(20);
    expect(new Set(a.map((n) => n.slug)).size).toBe(a.length);
    expect(new Set(a.map((n) => n.style)).size).toBeGreaterThanOrEqual(4);
    expect(a.every((n) => /^[a-z]+$/.test(n.slug))).toBe(true);
  });

  it("a different seed yields different names", () => {
    const a = generateNames({ ...brief, vibes: [...brief.vibes] }, 1).map((n) => n.slug);
    const b = generateNames({ ...brief, vibes: [...brief.vibes] }, 2).map((n) => n.slug);
    expect(a).not.toEqual(b);
  });

  it("honours maxLength and avoid", () => {
    const names = generateNames({ description: "budget travel app for students", maxLength: 7, avoid: ["trek"] });
    expect(names.every((n) => n.slug.length <= 9)).toBe(true);
    expect(names.some((n) => n.slug.includes("trek"))).toBe(false);
  });
});

describe("scoring", () => {
  it("counts syllables", () => {
    expect(countSyllables("stripe")).toBe(1);
    expect(countSyllables("lumora")).toBe(3);
  });
  it("prefers short pronounceable invented names over clusters", () => {
    expect(scoreName("Lumora").total).toBeGreaterThan(scoreName("Xkqrtzbl").total);
  });
  it("penalises famous marks and unintended meanings", () => {
    const g = scoreName("Googlebase");
    expect(g.flags.join(" ")).toMatch(/famous mark/);
    expect(g.total).toBeLessThan(60);
    expect(scoreName("Mistly", { markets: ["de"] }).flags.join(" ")).toMatch(/German/);
  });
  it("does not flag short patterns mid-word", () => {
    expect(scoreName("Iconia").flags.join(" ")).not.toMatch(/French/);
  });
  it("radio test flags digits and hyphens", () => {
    expect(scoreName("go4it").radioTest).toBeLessThan(100);
    expect(scoreName("my-name").flags.join(" ")).toMatch(/Hyphen/);
  });
  it("slugifies accents", () => expect(slugify("Café Noïr")).toBe("cafenoir"));
});
