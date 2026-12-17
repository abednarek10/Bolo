// Registrar price matrix.
//
// Snapshot prices (USD) for first-year registration and renewal. .com figures are
// taken from Porkbun's public domain-cost calculator (competitor prices sourced from
// tldes.com, checked 2026-10-13) and cross-checked against independent 2026 roundups;
// other TLDs are list prices and are marked approximate. Porkbun prices are refreshed
// live from its public pricing API at request time (see pricing.ts). Always confirm
// at checkout — registry fees change and premium names are priced individually.

export const PRICE_SNAPSHOT_DATE = "2026-10-13";

export interface Registrar {
  id: string;
  name: string;
  privacyIncluded: boolean;
  privacyCost: number; // per year when not included
  apiPurchase: boolean; // Bolo can register in-platform with credentials
  searchUrl: (domain: string) => string;
  notes: string;
  /** [register, renew] by TLD. Missing TLD = not sold here. */
  prices: Record<string, [number, number]>;
}

export const REGISTRARS: Registrar[] = [
  {
    id: "cloudflare",
    name: "Cloudflare",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: false,
    searchUrl: () => "https://dash.cloudflare.com/?to=/:account/domains/register", // requires a Cloudflare login
    notes: "At-cost pricing (registry + ICANN fee), no markup on renewal. Requires Cloudflare DNS.",
    prices: {
      com: [10.46, 10.46], net: [11.86, 11.86], org: [10.11, 10.11], io: [50.0, 50.0], ai: [80.0, 80.0],
      co: [11.5, 27.0], app: [14.2, 14.2], dev: [12.2, 12.2], xyz: [11.2, 11.2], tech: [44.0, 44.0],
      studio: [24.0, 24.0],
    },
  },
  {
    id: "porkbun",
    name: "Porkbun",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: true,
    searchUrl: (d) => `https://porkbun.com/checkout/search?q=${encodeURIComponent(d)}`,
    notes: "Near-cost pricing, free WHOIS privacy and SSL; public API supports pricing and registration.",
    prices: {
      com: [11.08, 11.08], net: [12.52, 12.52], org: [10.74, 10.74], io: [46.85, 46.85], ai: [79.48, 79.48],
      co: [11.62, 27.5], app: [14.93, 14.93], dev: [12.87, 12.87], xyz: [2.04, 12.98], so: [64.0, 64.0],
      tech: [6.5, 47.0], studio: [4.5, 25.0],
    },
  },
  {
    id: "namecheap",
    name: "Namecheap",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: true,
    searchUrl: (d) => `https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(d)}`,
    notes: "Low first-year promos; renewals are materially higher. API needs account eligibility + whitelisted IP.",
    prices: {
      com: [11.18, 18.68], net: [12.98, 16.98], org: [9.98, 15.98], io: [39.98, 59.98], ai: [89.98, 97.98],
      co: [9.98, 32.98], app: [15.98, 19.98], dev: [13.98, 17.98], xyz: [1.98, 14.98], so: [59.98, 72.98],
      tech: [5.98, 54.98], studio: [3.98, 29.98],
    },
  },
  {
    id: "spaceship",
    name: "Spaceship",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: false,
    searchUrl: (d) => `https://www.spaceship.com/domain-search/?query=${encodeURIComponent(d)}`,
    notes: "Namecheap-owned budget registrar; aggressive first-year pricing.",
    prices: {
      com: [10.18, 13.68], net: [11.88, 14.98], org: [9.48, 13.98], io: [34.98, 54.98], ai: [79.0, 88.0],
      co: [8.98, 28.98], app: [13.98, 17.48], dev: [11.98, 15.48], xyz: [1.48, 12.98],
    },
  },
  {
    id: "dynadot",
    name: "Dynadot",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: false,
    searchUrl: (d) => `https://www.dynadot.com/domain/search?domain=${encodeURIComponent(d)}`,
    notes: "Strong aftermarket + backorder tooling; competitive renewals.",
    prices: {
      com: [10.88, 11.98], net: [12.49, 13.99], org: [9.99, 12.49], io: [45.99, 54.99], ai: [84.0, 84.0],
      co: [9.99, 29.99], app: [14.99, 16.99], dev: [12.99, 14.99], xyz: [1.99, 12.99], so: [62.0, 70.0],
    },
  },
  {
    id: "godaddy",
    name: "GoDaddy",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: false,
    searchUrl: (d) => `https://www.godaddy.com/domainsearch/find?domainToCheck=${encodeURIComponent(d)}`,
    notes: "Large first-year discounts but the steepest renewals; API restricted to larger accounts since 2024.",
    prices: {
      com: [13.19, 23.19], net: [14.99, 24.99], org: [9.99, 24.99], io: [59.99, 69.99], ai: [99.99, 119.99],
      co: [11.99, 44.99], app: [15.99, 24.99], dev: [15.99, 24.99], xyz: [2.99, 19.99], so: [79.99, 89.99],
      tech: [6.99, 64.99], studio: [5.99, 39.99],
    },
  },
  {
    id: "squarespace",
    name: "Squarespace",
    privacyIncluded: true,
    privacyCost: 0,
    apiPurchase: false,
    searchUrl: (d) => `https://domains.squarespace.com/domain-search?query=${encodeURIComponent(d)}`,
    notes: "Former Google Domains registrar; simple UX, premium pricing.",
    prices: {
      com: [20.0, 20.0], net: [20.0, 20.0], org: [20.0, 20.0], io: [70.0, 70.0], ai: [140.0, 140.0],
      co: [30.0, 30.0], app: [20.0, 20.0], dev: [20.0, 20.0], xyz: [20.0, 20.0],
    },
  },
];

export const REGISTRAR_BY_ID = Object.fromEntries(REGISTRARS.map((r) => [r.id, r]));
