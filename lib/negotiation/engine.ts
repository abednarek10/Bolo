import type { NegotiationPlan, NegotiationTurn, Valuation } from "../types";
import { estimateValue } from "../domains/valuation";
import type { RegistrationInfo } from "../types";

// Bolo's negotiation agent for acquiring a registered domain.
// Principles (standard domain-brokerage practice):
//  - Anchor low but credible (well below fair value, never insulting).
//  - Never reveal budget, funding or launch dates; buy as an individual, not "the startup".
//  - Concede in shrinking steps so the seller reads a converging ceiling.
//  - Always close through escrow / marketplace transfer, never wire to a stranger.
//  - Keep a BATNA visible: the alternatives Bolo already priced.

export interface NegotiationInput {
  domain: string;
  budget: number;
  askingPrice?: number; // listed BIN price, if any
  registration?: RegistrationInfo;
  urgency?: "low" | "normal" | "high";
  alternatives?: string[]; // available domains the founder would accept instead
}

const roundNice = (n: number) => {
  if (n < 200) return Math.round(n / 10) * 10;
  if (n < 2000) return Math.round(n / 50) * 50;
  if (n < 20000) return Math.round(n / 250) * 250;
  return Math.round(n / 1000) * 1000;
};

export function marketplaceLinks(domain: string) {
  const d = encodeURIComponent(domain);
  return [
    { name: "Afternic", url: `https://www.afternic.com/domain/${d}`, note: "GoDaddy's marketplace — Fast Transfer names close in hours." },
    { name: "Sedo", url: `https://sedo.com/search/details/?domain=${d}`, note: "Largest European marketplace; built-in offer system and escrow." },
    { name: "Atom (Squadhelp)", url: `https://www.atom.com/name/${d.replace(/\..*$/, "")}`, note: "Curated brandables with fixed prices and payment plans." },
    { name: "Dynadot", url: `https://www.dynadot.com/market/search?domain=${d}`, note: "Marketplace + backorders if the name is expiring." },
    { name: "WHOIS / RDAP", url: `https://lookup.icann.org/en/lookup?name=${d}`, note: "Find the registrar and any privacy-proxy contact form." },
  ];
}

export const ESCROW = [
  { name: "Escrow.com", url: "https://www.escrow.com/domains", note: "Licensed escrow; buyer funds are released only after the transfer completes." },
  { name: "Marketplace escrow", url: "https://www.afternic.com", note: "Afternic/Sedo/Dynadot collect payment and push the domain to your account." },
];

export function planNegotiation(input: NegotiationInput): NegotiationPlan {
  const valuation: Valuation = estimateValue(input.domain);
  const budget = Math.max(50, input.budget);
  const urgencyMult = input.urgency === "high" ? 1.15 : input.urgency === "low" ? 0.85 : 1;

  // Target: what a well-run negotiation usually lands at — below the seller's ask,
  // near fair-mid, never above budget.
  const fairCeiling = input.askingPrice ? Math.min(input.askingPrice, valuation.high) : valuation.high;
  let target = Math.min(budget, Math.max(valuation.low, valuation.mid * urgencyMult));
  if (input.askingPrice) target = Math.min(target, input.askingPrice * 0.75);

  const walkAway = roundNice(Math.min(budget, fairCeiling * 1.05));
  // Keep negotiating room: the target always sits meaningfully below the walk-away.
  target = roundNice(Math.min(target, walkAway * 0.8));
  const opening = roundNice(Math.max(valuation.low * 0.35, Math.min(target * 0.4, walkAway * 0.35)));

  // Shrinking concessions: 45% → 30% → 15% → 10% of the remaining gap to walk-away.
  const steps: number[] = [opening];
  let cur = opening;
  for (const f of [0.45, 0.3, 0.15, 0.1]) {
    cur = roundNice(cur + (walkAway - cur) * f);
    if (cur > steps[steps.length - 1] && cur <= walkAway) steps.push(cur);
  }

  const tactics = [
    "Write from a personal address, not a company domain — sellers price-discriminate against funded startups.",
    "Never state your budget, raise or launch date. Let the seller name a number first if they will.",
    `Open at $${opening.toLocaleString()} and concede in shrinking steps (${steps.map((s) => "$" + s.toLocaleString()).join(" → ")}) so they read a converging ceiling.`,
    `Your walk-away is $${walkAway.toLocaleString()}. Above that, Bolo's priced alternatives are the better deal.`,
    "Offer speed and certainty instead of money: 'I can pay through Escrow.com this week.'",
    "Ask about a lease-to-own or payment plan if the gap is large — many investors accept 12–24 month terms.",
  ];
  if (input.registration?.expiresAt) {
    const days = Math.round((new Date(input.registration.expiresAt).getTime() - Date.now()) / 86_400_000);
    if (days >= 0 && days < 75) tactics.unshift(`The domain expires in ${days} days — place backorders (Dynadot, DropCatch) as a parallel path and slow-walk the negotiation.`);
  }
  if (input.registration?.pendingDelete) tactics.unshift("Status shows pending delete — do not negotiate; backorder it and it may drop to you at registration price.");

  const label = input.domain;
  const body = [
    "Hi,",
    "",
    `I came across ${label} and wanted to ask whether you'd consider selling it. It's for a small personal project, so my budget is modest, but I can move quickly and pay through Escrow.com so the transfer is safe for both of us.`,
    "",
    `Would you consider $${opening.toLocaleString()}? If you have a number in mind, I'm happy to hear it.`,
    "",
    "Thanks,",
    "[Your first name]",
  ].join("\n");

  return {
    domain: input.domain,
    valuation,
    opening,
    target,
    walkAway,
    steps,
    tactics,
    channels: marketplaceLinks(input.domain),
    firstMessage: { subject: `Question about ${label}`, body },
    escrow: ESCROW,
  };
}

/** Extract a dollar figure from a seller's reply ("$4,500", "4.5k", "USD 4500"). */
export function parsePrice(text: string): number | undefined {
  const m =
    text.match(/\$\s?([\d,]+(?:\.\d+)?)\s*(k|K)?/) ??
    text.match(/(?:usd|eur|€|£)\s?([\d,]+(?:\.\d+)?)\s*(k|K)?/i) ??
    text.match(/\b([\d,]+(?:\.\d+)?)\s*(k|K)\b/) ??
    text.match(/\b(\d{3,7})\b/);
  if (!m) return undefined;
  const n = Number(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Decide the next move given the seller's reply and the offers made so far. */
export function nextMove(plan: NegotiationPlan, sellerReply: string, offersMade: number[]): NegotiationTurn {
  const ask = parsePrice(sellerReply);
  const lastOffer = offersMade[offersMade.length - 1] ?? plan.opening;
  const nextStep = plan.steps.find((s) => s > lastOffer);
  const refusal = /not (for sale|selling|interested)|no thanks|won't sell/i.test(sellerReply);

  if (refusal && !ask) {
    return {
      action: "clarify",
      message:
        "Totally understand. If anything changes — or if there's a number that would make it worth your while — I'd be glad to hear it. I'm flexible on timing and happy to use escrow.",
      reasoning: "Seller declined without a price. Leave the door open politely and move to alternatives; most owners who reply at all will sell at some number.",
    };
  }
  if (!ask) {
    return {
      action: "clarify",
      offer: lastOffer,
      message: `Thanks for getting back to me. To make this easy — is there a price you'd accept? My current offer is $${lastOffer.toLocaleString()}.`,
      reasoning: "No number in the reply. Get the seller to anchor before conceding anything.",
    };
  }
  if (ask <= plan.target) {
    return {
      action: "accept",
      sellerAsk: ask,
      offer: ask,
      message: `That works for me. Let's do $${ask.toLocaleString()} through Escrow.com — I'll open the transaction today. Which registrar is the domain at?`,
      reasoning: `$${ask.toLocaleString()} is at or below your target of $${plan.target.toLocaleString()}. Close fast before the seller re-anchors.`,
    };
  }
  if (ask <= plan.walkAway) {
    const meet = Math.min(plan.walkAway, Math.round(((lastOffer + ask) / 2) / 50) * 50);
    const offer = nextStep ? Math.min(nextStep, meet) : meet;
    return {
      action: "counter",
      sellerAsk: ask,
      offer,
      message: `I appreciate the number. It's a bit beyond what I can do for this project — I could stretch to $${offer.toLocaleString()} and pay through escrow this week. Would that work?`,
      reasoning: `Ask ($${ask.toLocaleString()}) is inside your walk-away ($${plan.walkAway.toLocaleString()}). Counter with the next concession step; you're converging.`,
    };
  }
  if (nextStep && ask < plan.walkAway * 1.6) {
    return {
      action: "counter",
      sellerAsk: ask,
      offer: nextStep,
      message: `Thanks — that's well above my budget, honestly. The most I can realistically do is $${nextStep.toLocaleString()}. If a payment plan helps, I'm open to splitting it over a few months.`,
      reasoning: `Ask is above walk-away but within reach. Move one step (to $${nextStep.toLocaleString()}) and introduce a payment plan to bridge value without raising price.`,
    };
  }
  return {
    action: "walk",
    sellerAsk: ask,
    message: `Thanks for considering it. That's out of reach for me, so I'll pass for now — if your price changes, feel free to reach out.`,
    reasoning: `Ask ($${ask.toLocaleString()}) is far above your walk-away ($${plan.walkAway.toLocaleString()}) and estimated value (≈$${plan.valuation.mid.toLocaleString()}). Walk politely — sellers often come back — and buy an available alternative now.`,
  };
}
