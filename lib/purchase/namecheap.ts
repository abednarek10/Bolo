// Namecheap XML API adapter (namecheap.domains.create).
// Requirements (Namecheap API FAQ): API access enabled on an eligible account
// (≥20 domains, ≥$50 balance, or ≥$50 spent in 2 years) and a whitelisted IPv4.
// Use NAMECHEAP_SANDBOX=true with a sandbox account to test end to end.

import type { PurchaseResult } from "./porkbun";

export function namecheapEnabled() {
  return Boolean(
    process.env.NAMECHEAP_API_USER && process.env.NAMECHEAP_API_KEY && process.env.NAMECHEAP_CLIENT_IP && process.env.BOLO_REGISTRANT_JSON,
  );
}

interface Contact {
  firstName: string;
  lastName: string;
  address1: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
  phone: string;
  email: string;
}

export async function namecheapRegister(domain: string, years = 1): Promise<PurchaseResult> {
  if (!namecheapEnabled()) return { ok: false, dryRun: true, message: "Namecheap API is not configured." };
  const sandbox = process.env.NAMECHEAP_SANDBOX !== "false";
  const dryRun = process.env.BOLO_LIVE_PURCHASE !== "true" && !sandbox;
  if (dryRun) return { ok: true, dryRun, message: "Dry run — set BOLO_LIVE_PURCHASE=true (or use the sandbox) to place the order." };

  let c: Contact;
  try {
    c = JSON.parse(process.env.BOLO_REGISTRANT_JSON!) as Contact;
  } catch {
    return { ok: false, dryRun, message: "BOLO_REGISTRANT_JSON is not valid JSON." };
  }
  const params = new URLSearchParams({
    ApiUser: process.env.NAMECHEAP_API_USER!,
    ApiKey: process.env.NAMECHEAP_API_KEY!,
    UserName: process.env.NAMECHEAP_API_USER!,
    ClientIp: process.env.NAMECHEAP_CLIENT_IP!,
    Command: "namecheap.domains.create",
    DomainName: domain,
    Years: String(years),
    AddFreeWhoisguard: "yes",
    WGEnabled: "yes",
  });
  for (const role of ["Registrant", "Tech", "Admin", "AuxBilling"]) {
    params.set(`${role}FirstName`, c.firstName);
    params.set(`${role}LastName`, c.lastName);
    params.set(`${role}Address1`, c.address1);
    params.set(`${role}City`, c.city);
    params.set(`${role}StateProvince`, c.stateProvince);
    params.set(`${role}PostalCode`, c.postalCode);
    params.set(`${role}Country`, c.country);
    params.set(`${role}Phone`, c.phone);
    params.set(`${role}EmailAddress`, c.email);
  }
  const host = sandbox ? "https://api.sandbox.namecheap.com" : "https://api.namecheap.com";
  try {
    const res = await fetch(`${host}/xml.response`, { method: "POST", body: params, signal: AbortSignal.timeout(30000) });
    const xml = await res.text();
    const ok = /Status="OK"/.test(xml) && /Registered="true"/.test(xml);
    const err = xml.match(/<Error[^>]*>([^<]+)<\/Error>/)?.[1];
    const orderId = xml.match(/OrderID="(\d+)"/)?.[1];
    return { ok, dryRun: false, orderId, message: ok ? `Registered${sandbox ? " (sandbox)" : ""}.` : err ?? "Namecheap declined the order." };
  } catch (e) {
    return { ok: false, dryRun: false, message: `Namecheap request failed: ${(e as Error).message}` };
  }
}
