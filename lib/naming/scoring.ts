import type { Brief, NameScore } from "../types";
import { ALIASES, CONCEPTS, DICTIONARY, FAMOUS_MARKS, NEGATIVE_MEANINGS } from "./lexicon";

const VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);

export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Rough English syllable count: vowel groups with silent-e correction. */
export function countSyllables(word: string): number {
  const w = slugify(word).replace(/[0-9]/g, "");
  if (!w) return 0;
  const groups = w.match(/[aeiouy]+/g)?.length ?? 0;
  let n = groups;
  if (w.length > 3 && w.endsWith("e") && !w.endsWith("le") && !/[aeiouy]e$/.test(w)) n -= 1;
  return Math.max(1, n);
}

/** Longest run of consecutive consonants. */
function maxConsonantRun(w: string): number {
  let max = 0;
  let run = 0;
  for (const ch of w) {
    if (VOWELS.has(ch) || /[0-9]/.test(ch)) run = 0;
    else max = Math.max(max, ++run);
  }
  return max;
}

const HARD_CLUSTERS = /(q[^u]|[^aeiou]{4,}|xx|zx|xz|jj|vv|kq|wq|ii|uu|yy)/;
const AMBIGUOUS_SPELLINGS: [RegExp, string][] = [
  [/ph/, "'ph' can be heard as 'f'"],
  [/(c[kq]|k[cq])/, "'ck'/'kc' clusters are easy to misspell"],
  [/(ee|ea|ie|ei)/, "vowel pair may be misspelled when heard"],
  [/[0-9]/, "digits fail the radio test (4 vs four)"],
  [/(.)\1\1/, "triple letters are hard to read"],
  [/(.)\1$/, "doubled final letter is often dropped when typed"],
  [/x$/, "trailing 'x' is often heard as 'ks'/'cks'"],
  [/(y)(?=[^aeiou])/, "'y' used as a vowel may be heard as 'i'"],
  [/qu|kw/, "'qu'/'kw' spelling is ambiguous"],
  [/(s|c)(e|i)/, "soft 'c' vs 's' is ambiguous when spoken"],
];

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

export function scoreName(name: string, brief?: Partial<Brief>): NameScore {
  const slug = slugify(name);
  const flags: string[] = [];
  const len = slug.length;
  const syllables = countSyllables(slug);

  // --- Length: 4–8 chars is the sweet spot for brandable names.
  let length = 100;
  if (len < 3) length = 40;
  else if (len <= 4) length = 92;
  else if (len <= 8) length = 100;
  else if (len <= 10) length = 80;
  else if (len <= 12) length = 62;
  else length = clamp(60 - (len - 12) * 8);
  if (brief?.maxLength && len > brief.maxLength) {
    length -= 25;
    flags.push(`Longer than your ${brief.maxLength}-character limit`);
  }

  // --- Pronounceability: vowel ratio, consonant runs, illegal clusters.
  const vowelCount = [...slug].filter((c) => VOWELS.has(c)).length;
  const vowelRatio = len ? vowelCount / len : 0;
  let pronounceability = 100;
  pronounceability -= Math.abs(vowelRatio - 0.42) * 120;
  const run = maxConsonantRun(slug);
  if (run >= 3) pronounceability -= (run - 2) * 14;
  if (HARD_CLUSTERS.test(slug)) {
    pronounceability -= 22;
    flags.push("Contains a hard-to-pronounce letter cluster");
  }
  if (syllables > 4) pronounceability -= (syllables - 4) * 10;
  pronounceability = clamp(pronounceability);

  // --- Radio test: can someone spell it after hearing it once?
  let radioTest = 100;
  for (const [re, why] of AMBIGUOUS_SPELLINGS) {
    if (re.test(slug)) {
      radioTest -= 12;
      if (radioTest < 80 && !flags.includes(why)) flags.push(why);
    }
  }
  if (/-/.test(name)) {
    radioTest -= 30;
    flags.push("Hyphens fail the radio test");
  }
  radioTest = clamp(radioTest);

  // --- Memorability: short, 2–3 syllables, rhythm, alliteration.
  let memorability = 70;
  if (syllables >= 2 && syllables <= 3) memorability += 18;
  else if (syllables === 1) memorability += 10;
  else memorability -= (syllables - 3) * 8;
  if (len <= 7) memorability += 8;
  if (/^([bcdfghjklmnpqrstvwxz]).*\1/.test(slug)) memorability += 4; // internal rhyme / alliteration
  if (/(.)\1/.test(slug)) memorability += 2;
  memorability = clamp(memorability);

  // --- Distinctiveness: dictionary words are less ownable (trademark + SEO).
  let distinctiveness = 85;
  if (DICTIONARY.has(slug)) {
    distinctiveness = 52;
    flags.push("Common dictionary word — harder to trademark and to win the .com");
  }
  const genericParts = ["app", "hub", "ly", "ify", "tech", "soft", "solutions", "global", "digital", "online"];
  if (genericParts.some((g) => slug.endsWith(g) && slug.length > g.length + 2)) distinctiveness -= 12;
  for (const mark of FAMOUS_MARKS) {
    if (slug.includes(mark)) {
      distinctiveness = 5;
      flags.push(`Contains famous mark "${mark}" — high trademark risk`);
      break;
    }
  }
  distinctiveness = clamp(distinctiveness);

  // --- Relevance to the brief's keywords (soft signal; evocative > literal).
  let relevance = 60;
  const kws = (brief?.keywords ?? []).map(slugify).filter(Boolean);
  if (kws.length) {
    const direct = kws.some((k) => k.length >= 3 && (slug.includes(k.slice(0, 4)) || k.includes(slug.slice(0, 4))));
    // Evocative relevance: the name builds on a concept root the brief maps to (e.g. "agent" → "synth").
    const roots = kws.flatMap((k) => CONCEPTS[k] ?? CONCEPTS[ALIASES[k]] ?? []);
    const evocative = roots.some((r) => r.length >= 3 && slug.includes(r.slice(0, 3)));
    relevance = direct ? 90 : evocative ? 80 : 55;
  }

  // --- Negative meanings / brief exclusions.
  const markets = new Set(brief?.markets?.length ? [...brief.markets, "en"] : null);
  for (const neg of NEGATIVE_MEANINGS) {
    if (slug.includes(neg.pattern) && (markets.size === 0 || markets.has(neg.lang) || neg.lang === "en")) {
      // short patterns only count at word boundaries to avoid false positives (e.g. "con" in "icon")
      if (neg.pattern.length <= 3 && !(slug.startsWith(neg.pattern) || slug.endsWith(neg.pattern))) continue;
      flags.push(`Unintended meaning: ${neg.meaning}`);
      distinctiveness = clamp(distinctiveness - 35);
    }
  }
  for (const a of brief?.avoid ?? []) {
    const s = slugify(a);
    if (s && slug.includes(s)) flags.push(`Contains "${a}", which you asked to avoid`);
  }

  const total = Math.round(
    clamp(
      length * 0.16 +
        pronounceability * 0.2 +
        radioTest * 0.18 +
        memorability * 0.16 +
        distinctiveness * 0.2 +
        relevance * 0.1 -
        (flags.some((f) => f.startsWith("Unintended") || f.includes("famous mark")) ? 25 : 0),
    ),
  );

  const grade: NameScore["grade"] = total >= 93 ? "S" : total >= 85 ? "A" : total >= 75 ? "B" : total >= 62 ? "C" : "D";

  return {
    total,
    grade,
    length: Math.round(length),
    pronounceability: Math.round(pronounceability),
    memorability: Math.round(memorability),
    radioTest: Math.round(radioTest),
    distinctiveness: Math.round(distinctiveness),
    relevance: Math.round(relevance),
    flags,
    syllables,
  };
}
