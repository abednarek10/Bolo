"use client";

import type { Brief, DomainOffer, HandleCheck, NameIdea, NegotiationPlan, NegotiationTurn, TrademarkReport } from "@/lib/types";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export interface Status {
  ai: boolean;
  model: string | null;
  porkbun: boolean;
  namecheap: boolean;
  livePurchase: boolean;
  priceSnapshot: string;
}

export const api = {
  status: () => fetch("/api/status").then((r) => r.json() as Promise<Status>),
  names: (brief: Brief, seed = 0, exclude: string[] = []) => post<{ names: NameIdea[]; ai: boolean }>("/api/names", { brief, seed, exclude }),
  domains: (domains: string[]) => post<{ offers: DomainOffer[]; livePricing: boolean }>("/api/domains", { domains }),
  handles: (handle: string, platforms?: string[]) => post<{ checks: HandleCheck[] }>("/api/handles", { handle, platforms }),
  unified: (handle: string, platforms?: string[]) =>
    post<{ best: { handle: string; free: number; coverage: number; checks: HandleCheck[] }; all: { handle: string; free: number; coverage: number; checks: HandleCheck[] }[] }>(
      "/api/handles",
      { handle, platforms, unified: true },
    ),
  trademark: (name: string, description?: string) => post<TrademarkReport>("/api/trademark", { name, description }),
  plan: (input: NegotiationInputClient) => post<{ plan: NegotiationPlan }>("/api/negotiate", { mode: "plan", input }),
  reply: (input: NegotiationInputClient, sellerReply: string, offersMade: number[]) =>
    post<{ plan: NegotiationPlan; turn: NegotiationTurn }>("/api/negotiate", { mode: "reply", input, sellerReply, offersMade }),
  checkout: (items: { domain: string; registrarId: string; price: number; years: number }[]) =>
    post<{ results: CheckoutResult[] }>("/api/checkout", { items }),
};

export interface NegotiationInputClient {
  domain: string;
  budget: number;
  askingPrice?: number;
  urgency?: "low" | "normal" | "high";
  registration?: { expiresAt?: string; pendingDelete?: boolean; registrar?: string };
}

export interface CheckoutResult {
  domain: string;
  registrarId: string;
  price: number;
  mode: "api" | "handoff" | "error";
  ok: boolean;
  dryRun?: boolean;
  message: string;
  url?: string;
  orderId?: string;
}

export interface CartItem {
  domain: string;
  registrarId: string;
  registrar: string;
  price: number; // due today (first term incl. registry minimum)
  renew: number;
  years: number;
  tco5: number;
}
