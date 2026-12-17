// Shared domain model for Bolo. Everything that crosses the API boundary is typed here.

export type Vibe =
  | "bold"
  | "playful"
  | "premium"
  | "technical"
  | "warm"
  | "minimal"
  | "futuristic"
  | "trustworthy";

export type NameStyle =
  | "invented" // Kodak, Zillow
  | "real-word" // Apple, Notion
  | "compound" // Facebook, Snapchat
  | "blend" // Pinterest (pin + interest)
  | "metaphor" // Amazon, Stripe
  | "founder-friendly" // short, prefix/suffix friendly: Linear, Vercel
  | "classical"; // Latin/Greek roots: Veritas, Nova

export interface Brief {
  description: string; // what the founder is building
  audience?: string;
  keywords?: string[];
  vibes?: Vibe[];
  styles?: NameStyle[];
  avoid?: string[]; // words / sounds to avoid
  tlds?: string[]; // preferred TLDs, e.g. ["com","ai","io"]
  maxLength?: number; // max characters in the name
  budget?: number; // max USD for domain acquisition (incl. aftermarket)
  markets?: string[]; // ISO language codes to screen, e.g. ["es","de","fr"]
  count?: number;
}

export interface NameScore {
  total: number; // 0–100
  grade: "S" | "A" | "B" | "C" | "D";
  length: number;
  pronounceability: number;
  memorability: number;
  radioTest: number; // how unambiguous to spell when heard
  distinctiveness: number;
  relevance: number;
  flags: string[]; // human readable warnings
  syllables: number;
}

export interface NameIdea {
  name: string; // display form, e.g. "Lumora"
  slug: string; // lowercase ascii form, e.g. "lumora"
  style: NameStyle;
  rationale: string;
  pronunciation?: string;
  source: "ai" | "engine";
  score: NameScore;
}

export type Availability =
  | "available"
  | "taken"
  | "likely-available"
  | "likely-taken"
  | "unknown";

export type EvidenceSource = "rdap" | "dns" | "registrar" | "model" | "none";

export interface RegistrationInfo {
  registrar?: string;
  createdAt?: string;
  expiresAt?: string;
  statuses?: string[];
  pendingDelete?: boolean;
  parked?: boolean;
}

export interface DomainCheck {
  domain: string;
  tld: string;
  availability: Availability;
  source: EvidenceSource;
  confidence: number; // 0–1
  premium?: boolean;
  premiumPrice?: number;
  registration?: RegistrationInfo;
}

export interface RegistrarQuote {
  registrarId: string;
  registrar: string;
  register: number; // first-year price USD
  renew: number; // renewal price USD / yr
  transfer?: number;
  privacyIncluded: boolean;
  privacyCost: number;
  minYears: number;
  tco1: number;
  tco3: number;
  tco5: number;
  buyUrl: string;
  live: boolean; // came from a live price feed
  apiPurchase: boolean; // Bolo can buy in-platform through this registrar's API
  notes?: string;
}

export interface DomainOffer extends DomainCheck {
  quotes: RegistrarQuote[];
  best?: RegistrarQuote; // lowest 5-year total cost of ownership
  cheapestFirstYear?: RegistrarQuote;
  renewalTrap?: { registrar: string; firstYear: number; renew: number; markupPct: number };
}

export type HandleStatus = "available" | "taken" | "likely-available" | "likely-taken" | "invalid" | "unknown";

export interface HandleCheck {
  platformId: string;
  platform: string;
  handle: string;
  status: HandleStatus;
  source: "live" | "model" | "rules";
  profileUrl: string;
  claimUrl: string;
  note?: string;
}

export interface Valuation {
  low: number;
  mid: number;
  high: number;
  factors: string[];
}

export interface NegotiationPlan {
  domain: string;
  valuation: Valuation;
  opening: number;
  target: number;
  walkAway: number;
  steps: number[]; // planned concession ladder
  tactics: string[];
  channels: { name: string; url: string; note: string }[];
  firstMessage: { subject: string; body: string };
  escrow: { name: string; url: string; note: string }[];
}

export interface NegotiationTurn {
  action: "accept" | "counter" | "walk" | "clarify";
  offer?: number;
  sellerAsk?: number;
  message: string;
  reasoning: string;
}

export interface TrademarkReport {
  risk: "low" | "moderate" | "high";
  score: number; // 0 = clear, 100 = blocked
  findings: string[];
  niceClasses: { id: number; label: string }[];
  searches: { name: string; url: string }[];
}
