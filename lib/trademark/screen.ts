import type { TrademarkReport } from "../types";
import { DICTIONARY, FAMOUS_MARKS } from "../naming/lexicon";
import { slugify } from "../naming/scoring";
import { ALIASES } from "../naming/lexicon";

// A first-pass trademark *knockout* screen — not legal advice and not a clearance search.
// There is no free official keyword-search API for USPTO marks (TSDR is status lookup
// only and needs a key), so Bolo runs linguistic knockout checks locally and deep-links
// the official searches pre-filled with the name.

export const NICE: Record<number, string> = {
  9: "Software, apps, electronics",
  35: "Advertising, business services, retail",
  36: "Financial, insurance, real estate",
  38: "Telecommunications, messaging",
  41: "Education, entertainment, media",
  42: "SaaS, technology services, software development",
  43: "Restaurants, food & accommodation services",
  44: "Medical, health, beauty services",
  45: "Legal, security, social networking services",
  25: "Clothing, footwear",
  3: "Cosmetics, cleaning products",
  5: "Pharmaceuticals, supplements",
  29: "Packaged foods",
  30: "Coffee, baked goods",
  39: "Transport, delivery, travel booking",
  28: "Games, toys",
};

const INDUSTRY_CLASSES: Record<string, number[]> = {
  ai: [9, 42], developer: [9, 42], productivity: [9, 42], analytics: [9, 42], security: [9, 42, 45], automation: [9, 42],
  finance: [9, 36, 42], money: [36], crypto: [9, 36, 42], health: [9, 44, 5], fitness: [9, 41, 44], food: [43, 29, 30, 35],
  travel: [39, 43, 9], education: [9, 41], social: [9, 38, 45], communication: [9, 38], commerce: [35, 9], marketing: [35, 42],
  realestate: [36, 35], legal: [45], music: [9, 41], video: [9, 41], writing: [9, 41], gaming: [9, 28, 41], beauty: [3, 44, 35],
  fashion: [25, 35], logistics: [39, 9], energy: [9, 42], climate: [42, 35],
  hiring: [35, 9, 42], sales: [9, 35, 42], kids: [9, 41, 28], pets: [44, 35], home: [35, 9],
};

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Crude phonetic key so "Lyft"/"Lift", "Kwik"/"Quick" collide. */
export function phoneticKey(s: string): string {
  return slugify(s)
    .replace(/ph/g, "f").replace(/ck|q|c(?=[aou])/g, "k").replace(/c/g, "s").replace(/x/g, "ks").replace(/z/g, "s")
    .replace(/y/g, "i").replace(/w(?=[aeiou])/g, "v").replace(/(.)\1+/g, "$1").replace(/[aeiou]+/g, "a");
}

export function screenTrademark(name: string, description = ""): TrademarkReport {
  const slug = slugify(name);
  const findings: string[] = [];
  let score = 10;

  for (const mark of FAMOUS_MARKS) {
    if (slug === mark || slug.includes(mark)) {
      score = 95;
      findings.push(`Contains the famous mark “${mark}”. Famous marks are protected across all classes (dilution) — do not use.`);
      break;
    }
    if (mark.length >= 4 && (levenshtein(slug, mark) <= 1 || phoneticKey(slug) === phoneticKey(mark))) {
      score = Math.max(score, 80);
      findings.push(`Looks or sounds like “${mark}” — likelihood-of-confusion risk.`);
    }
  }

  const words = description.toLowerCase().split(/[^a-z]+/);
  const industries = [...new Set(words.map((w) => (INDUSTRY_CLASSES[w] ? w : ALIASES[w])).filter(Boolean))] as string[];
  const descriptiveHit = words.filter((w) => w.length > 3).some((w) => slug === w || (slug.includes(w) && w.length >= slug.length * 0.6));
  if (descriptiveHit) {
    score = Math.max(score, 55);
    findings.push("Name is largely descriptive of the product — descriptive marks are refused registration without acquired distinctiveness.");
  }
  if (DICTIONARY.has(slug)) {
    score = Math.max(score, 45);
    findings.push("Common word — likely already registered by others in some class; clearance must check your specific classes.");
  }
  if (!findings.length) findings.push("No knockout issues: the name is not a famous mark, not descriptive and not a common word. Invented/arbitrary marks are the strongest category.");

  const classes = [...new Set(industries.flatMap((i) => INDUSTRY_CLASSES[i] ?? []))];
  if (!classes.length) classes.push(9, 42);

  const q = encodeURIComponent(name);
  return {
    risk: score >= 70 ? "high" : score >= 40 ? "moderate" : "low",
    score,
    findings,
    niceClasses: classes.slice(0, 5).map((id) => ({ id, label: NICE[id] })),
    searches: [
      { name: "USPTO Trademark Search", url: `https://tmsearch.uspto.gov/search/search-results?query=${q}` },
      { name: "WIPO Global Brand Database", url: `https://branddb.wipo.int/en/similarname/results?sort=score%20desc&strategy=concept&brandName=${q}` },
      { name: "EUIPO eSearch", url: `https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/${q}` },
      { name: "UK IPO", url: `https://trademarks.ipo.gov.uk/ipo-tmtext?searchType=text&text=${q}` },
      { name: "OpenCorporates (company names)", url: `https://opencorporates.com/companies?q=${q}` },
      { name: "Google exact-match", url: `https://www.google.com/search?q=%22${q}%22` },
    ],
  };
}
