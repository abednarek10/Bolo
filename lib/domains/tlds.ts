export interface TldInfo {
  tld: string;
  label: string;
  signal: string; // what it communicates to customers and investors
  minYears: number; // registry minimum registration term
  trust: number; // 0–100 consumer trust / default-typing likelihood
  caveat?: string;
}

export const TLDS: TldInfo[] = [
  { tld: "com", label: ".com", signal: "Default for every audience; what people type when they hear your name.", minYears: 1, trust: 100 },
  { tld: "ai", label: ".ai", signal: "Signals an AI-native product; widely accepted by investors and developers.", minYears: 2, trust: 78, caveat: "Registry requires a 2-year minimum term." },
  { tld: "io", label: ".io", signal: "Developer-tool and SaaS convention.", minYears: 1, trust: 72, caveat: "Long-term status tied to the British Indian Ocean Territory; registry has said existing names continue." },
  { tld: "co", label: ".co", signal: "Short, startup-friendly; often mistyped as .com.", minYears: 1, trust: 64, caveat: "Typo leakage to .com — own both if you can." },
  { tld: "app", label: ".app", signal: "Clear for consumer apps; HTTPS enforced by the registry (HSTS preload).", minYears: 1, trust: 70 },
  { tld: "dev", label: ".dev", signal: "Developer audience; HTTPS enforced (HSTS preload).", minYears: 1, trust: 68 },
  { tld: "so", label: ".so", signal: "Notion popularised it for productivity tools.", minYears: 1, trust: 52 },
  { tld: "xyz", label: ".xyz", signal: "Cheap and flexible; lower consumer trust; often abused by spammers.", minYears: 1, trust: 40 },
  { tld: "net", label: ".net", signal: "Legacy fallback; reads as infrastructure.", minYears: 1, trust: 70 },
  { tld: "org", label: ".org", signal: "Non-profits, open source and communities.", minYears: 1, trust: 78 },
  { tld: "tech", label: ".tech", signal: "Hardware / deep-tech; renewal far above first year.", minYears: 1, trust: 48 },
  { tld: "studio", label: ".studio", signal: "Agencies and creative studios.", minYears: 1, trust: 50 },
];

export const TLD_BY_ID = Object.fromEntries(TLDS.map((t) => [t.tld, t]));
export const DEFAULT_TLDS = ["com", "ai", "io", "co", "app"];
