import type { DomainCheck, RegistrationInfo } from "../types";
import { DICTIONARY, FAMOUS_MARKS } from "../naming/lexicon";
import { countSyllables } from "../naming/scoring";

// Availability is resolved in three tiers, each labelled with its evidence source:
//  1. RDAP — the authoritative registry protocol that replaced WHOIS. A 404 from the
//     registry's RDAP server means "not registered" only when IANA's bootstrap lists
//     that server for the TLD (a 404 from an unknown server proves nothing).
//  2. DNS-over-HTTPS — NXDOMAIN at the root strongly suggests unregistered.
//  3. Statistical model — calibrated on how saturated each TLD is, used only when the
//     network is unavailable; always shown as "likely" in the UI, never as fact.

const BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json";
let bootstrap: { at: number; map: Map<string, string> } | null = null;
let bootstrapFailedAt = 0;
let dnsFailedAt = 0;

async function rdapBase(tld: string): Promise<string | null> {
  if (!bootstrap || Date.now() - bootstrap.at > 24 * 3600_000) {
    if (Date.now() - bootstrapFailedAt < 60_000) return null; // network down: don't stall every lookup
    try {
      const res = await fetch(BOOTSTRAP_URL, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) {
        bootstrapFailedAt = Date.now();
        return null;
      }
      const json = (await res.json()) as { services: [string[], string[]][] };
      const map = new Map<string, string>();
      for (const [tlds, urls] of json.services) {
        const url = urls.find((u) => u.startsWith("https")) ?? urls[0];
        for (const t of tlds) map.set(t.toLowerCase(), url.endsWith("/") ? url : url + "/");
      }
      bootstrap = { at: Date.now(), map };
    } catch {
      bootstrapFailedAt = Date.now();
      return null;
    }
  }
  return bootstrap.map.get(tld) ?? null;
}

interface RdapDoc {
  status?: string[];
  events?: { eventAction: string; eventDate: string }[];
  entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, string, string][]] }[];
}

export function parseRdap(doc: RdapDoc): RegistrationInfo {
  const ev = (a: string) => doc.events?.find((e) => e.eventAction === a)?.eventDate;
  const registrarEntity = doc.entities?.find((e) => e.roles?.includes("registrar"));
  const fn = registrarEntity?.vcardArray?.[1]?.find((v) => v[0] === "fn")?.[3];
  const statuses = doc.status ?? [];
  return {
    registrar: typeof fn === "string" ? fn : undefined,
    createdAt: ev("registration"),
    expiresAt: ev("expiration"),
    statuses,
    pendingDelete: statuses.some((s) => /pending ?delete|redemption/i.test(s)),
  };
}

async function viaRdap(domain: string, tld: string): Promise<DomainCheck | null> {
  const base = await rdapBase(tld);
  if (!base) return null;
  try {
    const res = await fetch(`${base}domain/${domain}`, {
      headers: { accept: "application/rdap+json" },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 404) return { domain, tld, availability: "available", source: "rdap", confidence: 0.97 };
    if (res.ok) {
      const registration = parseRdap((await res.json()) as RdapDoc);
      return { domain, tld, availability: "taken", source: "rdap", confidence: 1, registration };
    }
    return null; // 429/5xx → try the next tier
  } catch {
    return null;
  }
}

async function viaDns(domain: string, tld: string): Promise<DomainCheck | null> {
  if (Date.now() - dnsFailedAt < 60_000) return null;
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${domain}&type=NS`, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      dnsFailedAt = Date.now();
      return null;
    }
    const json = (await res.json()) as { Status: number; Answer?: unknown[]; Authority?: unknown[] };
    if (json.Status === 3) return { domain, tld, availability: "likely-available", source: "dns", confidence: 0.85 };
    if (json.Status === 0) return { domain, tld, availability: "taken", source: "dns", confidence: 0.92 };
    return null;
  } catch {
    dnsFailedAt = Date.now();
    return null;
  }
}

const TLD_SATURATION: Record<string, number> = {
  com: 1, net: 0.7, org: 0.62, ai: 0.62, io: 0.6, co: 0.6, app: 0.42, dev: 0.4, so: 0.35, xyz: 0.33, tech: 0.3, studio: 0.25,
};

/** Probability the exact domain is already registered, from name shape + TLD saturation. */
export function registeredProbability(label: string, tld: string): number {
  const len = label.length;
  if (FAMOUS_MARKS.includes(label)) return 0.999;
  let p: number;
  if (DICTIONARY.has(label)) p = 0.995;
  else if (len <= 4) p = 0.995;
  // Invented strings: the space of pronounceable 6+ letter strings is far larger than
  // the ~170M registered .coms, so saturation falls off quickly with length.
  else if (len === 5) p = 0.88;
  else if (len === 6) p = 0.62;
  else if (len === 7) p = 0.44;
  else if (len === 8) p = 0.32;
  else if (len <= 10) p = 0.2;
  else p = 0.1;
  // Easy-to-say names are more contested.
  const syl = countSyllables(label);
  if (syl <= 2 && len <= 7) p += 0.05;
  if (/[qxzj]/.test(label)) p -= 0.08;
  if (/(.)\1/.test(label)) p -= 0.03;
  p *= TLD_SATURATION[tld] ?? 0.3;
  if (DICTIONARY.has(label)) p = Math.max(p, tld === "com" ? 0.995 : 0.85);
  return Math.max(0.02, Math.min(0.995, p));
}

export function modelCheck(domain: string): DomainCheck {
  const [label, ...rest] = domain.split(".");
  const tld = rest.join(".");
  const p = registeredProbability(label, tld);
  return {
    domain,
    tld,
    availability: p >= 0.5 ? "likely-taken" : "likely-available",
    source: "model",
    confidence: Math.round(Math.max(p, 1 - p) * 100) / 100,
  };
}

export async function checkDomain(domain: string): Promise<DomainCheck> {
  const d = domain.toLowerCase().trim();
  const tld = d.split(".").slice(1).join(".");
  return (await viaRdap(d, tld)) ?? (await viaDns(d, tld)) ?? modelCheck(d);
}

/** Bounded-concurrency batch check — fast without hammering registries. */
export async function checkDomains(domains: string[], concurrency = 12): Promise<DomainCheck[]> {
  const results: DomainCheck[] = new Array(domains.length);
  let i = 0;
  const worker = async () => {
    while (i < domains.length) {
      const idx = i++;
      results[idx] = await checkDomain(domains[idx]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, domains.length) }, worker));
  return results;
}
