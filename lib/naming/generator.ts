import type { Brief, NameIdea, NameStyle } from "../types";
import {
  ALIASES,
  DICTIONARY,
  CLASSICAL,
  CODAS,
  CONCEPTS,
  METAPHORS,
  NUCLEI,
  ONSETS,
  VIBE_SUFFIXES,
} from "./lexicon";
import { scoreName, slugify } from "./scoring";

const STOPWORDS = new Set(
  "a an the and or but for to of in on at by with from into that this these those is are be been it its we our you your they their i my me app platform tool tools product company startup build building helps help make makes using use based new best simple easy way people users who what which where when how all any can will just more most very really like also about for company companies founder founders price prices pricing lowest cheapest cheap business businesses service services customer customers small people buy buying name names naming claim claims handle handles social media find finding get gets lets let them their via across everything everyone one place take takes feel feels gen want wants need needs thing things".split(
    " ",
  ),
);

/** Small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function extractKeywords(text: string, extra: string[] = []): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  const counts = new Map<string, number>();
  for (const w of [...extra.map((e) => e.toLowerCase()), ...words]) counts.set(w, (counts.get(w) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 12);
}

/** Expand keywords into evocative roots using concept clusters. */
export function conceptRoots(keywords: string[]): string[] {
  const roots = new Set<string>();
  for (const k of keywords) {
    const key = CONCEPTS[k] ? k : ALIASES[k];
    if (key && CONCEPTS[key]) CONCEPTS[key].forEach((r) => roots.add(r));
    else if (k.length >= 4 && k.length <= 8) roots.add(k);
  }
  if (roots.size < 6) ["spark", "nova", "flow", "beacon", "atlas", "pulse"].forEach((r) => roots.add(r));
  return [...roots];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pick = <T,>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length)];

function trimRoot(root: string, r: () => number): string {
  // Take a pronounceable fragment: first syllable-ish chunk (2–5 chars ending before a vowel run end)
  const m = root.match(/^[^aeiouy]*[aeiouy]+[^aeiouy]?/);
  const head = m ? m[0] : root.slice(0, 3);
  return r() > 0.5 ? head : root.slice(0, Math.min(root.length, 4 + Math.floor(r() * 2)));
}

function blend(a: string, b: string): string {
  // Portmanteau on a shared letter when possible (e.g. "spark" + "kite" -> "sparkite").
  for (let i = Math.min(a.length - 1, 4); i >= 2; i--) {
    const tail = a.slice(-i);
    if (b.startsWith(tail)) return a + b.slice(i);
  }
  const vowelEnd = /[aeiouy]$/.test(a);
  const vowelStart = /^[aeiouy]/.test(b);
  if (vowelEnd && vowelStart) return a + b.slice(1);
  const cut = Math.max(2, Math.ceil(a.length * 0.6));
  return a.slice(0, cut) + b.slice(Math.floor(b.length * 0.35));
}

function invent(r: () => number, suffixes: string[]): string {
  const syl = r() > 0.6 ? 3 : 2;
  let w = "";
  for (let i = 0; i < syl; i++) {
    w += pick(ONSETS, r) + pick(NUCLEI, r);
    if (i === syl - 1) w += pick(CODAS, r);
  }
  if (r() > 0.55) w = w.replace(/[aeiou]+[a-z]?$/, "") + pick(suffixes, r);
  return w;
}

interface Candidate {
  name: string;
  style: NameStyle;
  rationale: string;
}

export function generateCandidates(brief: Brief, seed = 0): Candidate[] {
  const keywords = extractKeywords(brief.description, brief.keywords ?? []);
  const roots = conceptRoots(keywords);
  const r = rng(hashString(brief.description + "|" + seed));
  const vibes = brief.vibes?.length ? brief.vibes : ["bold", "minimal"];
  const suffixes = vibes.flatMap((v) => VIBE_SUFFIXES[v] ?? []);
  const styles: NameStyle[] = brief.styles?.length
    ? brief.styles
    : ["invented", "blend", "compound", "metaphor", "classical", "founder-friendly", "real-word"];

  const out: Candidate[] = [];
  const push = (name: string, style: NameStyle, rationale: string) => {
    const clean = name.replace(/[^a-zA-Z]/g, "");
    if (clean.length >= 3 && clean.length <= 14) out.push({ name: cap(clean.toLowerCase()), style, rationale });
  };

  const perStyle = Math.max(6, Math.ceil(((brief.count ?? 36) * 2) / styles.length));
  for (const style of styles) {
    for (let i = 0; i < perStyle; i++) {
      const a = pick(roots, r);
      const b = pick(roots.filter((x) => x !== a), r) ?? pick(METAPHORS, r);
      switch (style) {
        case "invented": {
          const base = r() > 0.5 ? trimRoot(a, r) + pick(suffixes.length ? suffixes : ["a", "o"], r) : invent(r, suffixes.length ? suffixes : ["a"]);
          push(base, style, r() > 0.5 && base.startsWith(a.slice(0, 2)) ? `Coined from “${a}”, shaped to feel ${vibes[0]}.` : `Invented, ownable word tuned for a ${vibes[0]} feel — easy to trademark.`);
          break;
        }
        case "blend":
          push(blend(a, b), style, `Portmanteau of “${a}” + “${b}”.`);
          break;
        case "compound":
          push(a + b, style, `Two familiar words — “${a}” and “${b}” — that read instantly.`);
          break;
        case "metaphor": {
          const m = pick(METAPHORS, r);
          push(m, style, `“${m}” as a metaphor: a concrete image customers can hold onto.`);
          break;
        }
        case "classical": {
          const [root, meaning] = pick(CLASSICAL, r);
          const variant = r() > 0.5 ? root : root.replace(/(us|um|is|os)$/, "") + pick(["a", "o", "ia", "en"], r);
          push(variant, style, `From the classical root “${root}” (${meaning}).`);
          break;
        }
        case "founder-friendly": {
          const t = trimRoot(a, r);
          const word = t + pick(["ly", "io", "o", "a", "r", "el", "en"], r);
          push(word, style, `Short and punchy from “${a}” — works as a verb, a handle and a logo.`);
          break;
        }
        case "real-word": {
          const realRoots = roots.filter((x) => DICTIONARY.has(x));
          const w = r() > 0.4 && realRoots.length ? pick(realRoots, r) : pick(METAPHORS, r);
          push(w, style, `A real word with built-in meaning (“${w}”) — expect premium/aftermarket .com.`);
          break;
        }
      }
    }
  }

  // Deduplicate by slug
  const seen = new Set<string>();
  return out.filter((c) => {
    const s = slugify(c.name);
    if (seen.has(s)) return false;
    seen.add(s);
    return true;
  });
}

export function generateNames(brief: Brief, seed = 0): NameIdea[] {
  const keywords = extractKeywords(brief.description, brief.keywords ?? []);
  const scoringBrief = { ...brief, keywords };
  const ideas = generateCandidates(brief, seed)
    .map<NameIdea>((c) => ({
      name: c.name,
      slug: slugify(c.name),
      style: c.style,
      rationale: c.rationale,
      source: "engine",
      score: scoreName(c.name, scoringBrief),
    }))
    .filter((n) => !brief.maxLength || n.slug.length <= brief.maxLength + 2)
    .filter((n) => !(brief.avoid ?? []).some((a) => a && n.slug.includes(slugify(a))));

  // Diversity-aware ranking: top by score but cap each style's share.
  ideas.sort((a, b) => b.score.total - a.score.total);
  const limit = brief.count ?? 36;
  const perStyleCap = Math.ceil(limit / 3);
  const styleCount = new Map<string, number>();
  const ranked: NameIdea[] = [];
  for (const idea of ideas) {
    const n = styleCount.get(idea.style) ?? 0;
    if (n >= perStyleCap) continue;
    styleCount.set(idea.style, n + 1);
    ranked.push(idea);
    if (ranked.length >= limit) break;
  }
  return ranked;
}
