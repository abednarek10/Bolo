import type { RegistrarQuote } from "../types";
import { REGISTRARS, type Registrar } from "./registrars";
import { TLD_BY_ID } from "./tlds";

type LivePrices = Record<string, { registration: number; renewal: number; transfer?: number }>;

let porkbunCache: { at: number; data: LivePrices } | null = null;
const SIX_HOURS = 6 * 60 * 60 * 1000;

/** Porkbun's pricing endpoint is public (no auth). Cached for 6h; fails soft. */
export async function fetchPorkbunPrices(timeoutMs = 4000): Promise<LivePrices | null> {
  if (porkbunCache && Date.now() - porkbunCache.at < SIX_HOURS) return porkbunCache.data;
  try {
    const res = await fetch("https://api.porkbun.com/api/json/v3/pricing/get", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { status: string; pricing?: Record<string, { registration: string; renewal: string; transfer?: string }> };
    if (json.status !== "SUCCESS" || !json.pricing) return null;
    const data: LivePrices = {};
    for (const [tld, p] of Object.entries(json.pricing)) {
      data[tld] = { registration: Number(p.registration), renewal: Number(p.renewal), transfer: p.transfer ? Number(p.transfer) : undefined };
    }
    porkbunCache = { at: Date.now(), data };
    return data;
  } catch {
    return null;
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Total cost of ownership over N years, respecting the registry's minimum term
 * (e.g. .ai = 2 years up front): year 1 at the registration price, the rest at renewal.
 */
export function tco(register: number, renew: number, years: number, privacyPerYear = 0, minYears = 1): number {
  const y = Math.max(years, minYears);
  return round2(register + renew * (y - 1) + privacyPerYear * y);
}

export function quoteFor(
  registrar: Registrar,
  domain: string,
  tld: string,
  live?: LivePrices | null,
  premiumPrice?: number,
): RegistrarQuote | null {
  const snapshot = registrar.prices[tld];
  const liveRow = registrar.id === "porkbun" ? live?.[tld] : undefined;
  if (!snapshot && !liveRow) return null;
  let register = liveRow ? liveRow.registration : snapshot![0];
  let renew = liveRow ? liveRow.renewal : snapshot![1];
  if (premiumPrice && premiumPrice > register) {
    register = premiumPrice;
    renew = Math.max(renew, premiumPrice);
  }
  const minYears = TLD_BY_ID[tld]?.minYears ?? 1;
  const privacy = registrar.privacyIncluded ? 0 : registrar.privacyCost;
  return {
    registrarId: registrar.id,
    registrar: registrar.name,
    register: round2(register),
    renew: round2(renew),
    transfer: liveRow?.transfer,
    privacyIncluded: registrar.privacyIncluded,
    privacyCost: privacy,
    minYears,
    tco1: tco(register, renew, 1, privacy, minYears),
    tco3: tco(register, renew, 3, privacy, minYears),
    tco5: tco(register, renew, 5, privacy, minYears),
    buyUrl: registrar.searchUrl(domain),
    live: Boolean(liveRow),
    apiPurchase: registrar.apiPurchase,
    notes: registrar.notes,
  };
}

export function quotesFor(domain: string, live?: LivePrices | null, premiumPrice?: number): RegistrarQuote[] {
  const tld = domain.split(".").slice(1).join(".");
  return REGISTRARS.map((r) => quoteFor(r, domain, tld, live, premiumPrice))
    .filter((q): q is RegistrarQuote => q !== null)
    .sort((a, b) => a.tco5 - b.tco5 || a.register - b.register);
}

/** Flag registrars whose renewal is >40% above their own first-year price. */
export function findRenewalTrap(quotes: RegistrarQuote[]) {
  const best = quotes[0];
  const traps = quotes
    .filter((q) => q.register > 0 && q.renew / q.register > 1.4 && q.register <= (best?.register ?? Infinity) * 1.05)
    .map((q) => ({ registrar: q.registrar, firstYear: q.register, renew: q.renew, markupPct: Math.round((q.renew / q.register - 1) * 100) }))
    .sort((a, b) => b.markupPct - a.markupPct);
  return traps[0];
}
