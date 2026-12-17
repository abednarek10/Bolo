// Porkbun API v3 adapter. Pricing is public; checkDomain and domain/create need keys
// (create at porkbun.com/account/api and enable API access on the domain account).

const BASE = "https://api.porkbun.com/api/json/v3";

export function porkbunEnabled() {
  return Boolean(process.env.PORKBUN_API_KEY && process.env.PORKBUN_SECRET_API_KEY);
}

function authHeaders() {
  return {
    "content-type": "application/json",
    "X-API-Key": process.env.PORKBUN_API_KEY ?? "",
    "X-Secret-API-Key": process.env.PORKBUN_SECRET_API_KEY ?? "",
  };
}

export interface PorkbunCheck {
  available: boolean;
  premium: boolean;
  price?: number;
  renewal?: number;
}

export async function porkbunCheck(domain: string): Promise<PorkbunCheck | null> {
  if (!porkbunEnabled()) return null;
  try {
    const res = await fetch(`${BASE}/domain/checkDomain/${encodeURIComponent(domain)}`, {
      method: "POST",
      headers: authHeaders(),
      body: "{}",
      signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json()) as {
      status: string;
      response?: { avail: string; premium: string; price: string; additional?: { renewal?: { price: string } } };
    };
    if (json.status !== "SUCCESS" || !json.response) return null;
    const r = json.response;
    return {
      available: r.avail === "yes",
      premium: r.premium === "yes",
      price: Number(r.price) || undefined,
      renewal: Number(r.additional?.renewal?.price) || undefined,
    };
  } catch {
    return null;
  }
}

export interface PurchaseResult {
  ok: boolean;
  dryRun: boolean;
  message: string;
  orderId?: string;
}

/**
 * Register a domain. `costCents` must equal Porkbun's current price (Porkbun rejects
 * mismatches, which protects against silent price changes). Dry-run unless
 * BOLO_LIVE_PURCHASE === "true".
 */
export async function porkbunRegister(domain: string, costCents: number, years = 1): Promise<PurchaseResult> {
  if (!porkbunEnabled()) return { ok: false, dryRun: true, message: "Porkbun API keys are not configured." };
  const dryRun = process.env.BOLO_LIVE_PURCHASE !== "true";
  try {
    const res = await fetch(`${BASE}/domain/create/${encodeURIComponent(domain)}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ cost: costCents, agreeToTerms: "yes", years, dryRun }),
      signal: AbortSignal.timeout(20000),
    });
    const json = (await res.json()) as { status: string; message?: string; orderId?: string | number; wouldSucceed?: boolean };
    const ok = json.status === "SUCCESS" && (dryRun ? json.wouldSucceed !== false : true);
    return {
      ok,
      dryRun,
      orderId: json.orderId ? String(json.orderId) : undefined,
      message: json.message ?? (ok ? (dryRun ? "Dry run passed — enable live purchase to buy." : "Registered.") : "Porkbun declined the order."),
    };
  } catch (err) {
    return { ok: false, dryRun, message: `Porkbun request failed: ${(err as Error).message}` };
  }
}
