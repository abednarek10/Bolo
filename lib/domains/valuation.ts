import type { Valuation } from "../types";
import { DICTIONARY } from "../naming/lexicon";
import { countSyllables } from "../naming/scoring";

// Heuristic aftermarket valuation for a registered domain.
// Calibration anchors (public data):
//  - Dynadot Q2 2026: median aftermarket sale $18.87 across 54k+ sales; 88.9% under $50
//    (dominated by cheap non-.com and expiring names).
//  - Sedo Global Domain Report 2026: average marketplace sale ≈ $2,750.
//  - Brandable .com marketplaces (Atom, Squadhelp, Afternic BIN) typically list 6–9 letter
//    invented .coms at $2k–$10k; short dictionary .coms trade from five to seven figures.
// Output is a range, not a quote — the negotiation engine uses it to set anchors.

const TLD_MULT: Record<string, number> = { com: 1, ai: 0.45, io: 0.25, co: 0.18, net: 0.12, org: 0.12, app: 0.12, dev: 0.08 };

export function estimateValue(domain: string): Valuation {
  const [label, ...rest] = domain.toLowerCase().split(".");
  const tld = rest.join(".");
  const len = label.length;
  const factors: string[] = [];
  let base: number;

  if (DICTIONARY.has(label)) {
    base = len <= 4 ? 250_000 : len <= 6 ? 60_000 : 25_000;
    factors.push("Real dictionary word — scarce and heavily contested");
  } else if (len <= 3) {
    base = 40_000;
    factors.push("3 letters or fewer — liquid, investor-grade asset class");
  } else if (len === 4) {
    base = /[aeiou]/.test(label) && countSyllables(label) <= 2 ? 12_000 : 4_000;
    factors.push(len === 4 && base > 5000 ? "Pronounceable 4-letter name (CVCV-style premium)" : "4-letter acronym-style name");
  } else if (len <= 6) {
    base = 6_500;
    factors.push("Short brandable (5–6 letters)");
  } else if (len <= 8) {
    base = 3_200;
    factors.push("Mid-length brandable (7–8 letters)");
  } else if (len <= 11) {
    base = 1_400;
    factors.push("Longer name — thinner buyer pool");
  } else {
    base = 500;
    factors.push("12+ letters — low aftermarket demand");
  }

  if (/[0-9-]/.test(label)) {
    base *= 0.35;
    factors.push("Digits or hyphens cut resale value sharply");
  }
  const syl = countSyllables(label);
  if (syl <= 2) base *= 1.15;
  if (syl >= 4) {
    base *= 0.7;
    factors.push("4+ syllables");
  }

  const mult = TLD_MULT[tld] ?? 0.06;
  if (tld !== "com") factors.push(`.${tld} trades at roughly ${Math.round(mult * 100)}% of the equivalent .com`);
  base *= mult;

  const mid = Math.max(50, Math.round(base / 50) * 50);
  return {
    low: Math.max(25, Math.round((mid * 0.45) / 25) * 25),
    mid,
    high: Math.round((mid * 2.2) / 50) * 50,
    factors,
  };
}
