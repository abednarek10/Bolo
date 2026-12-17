import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody } from "@/lib/http";
import { DomainName } from "@/lib/schemas";
import { REGISTRAR_BY_ID } from "@/lib/domains/registrars";
import { porkbunEnabled, porkbunRegister } from "@/lib/purchase/porkbun";
import { namecheapEnabled, namecheapRegister } from "@/lib/purchase/namecheap";

const Body = z.object({
  items: z
    .array(z.object({ domain: DomainName, registrarId: z.string().max(30), price: z.number().min(0).max(1_000_000), years: z.number().int().min(1).max(10).default(1) }))
    .min(1)
    .max(50),
});

export async function POST(req: Request) {
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const results = await Promise.all(
    parsed.data.items.map(async (item) => {
      const registrar = REGISTRAR_BY_ID[item.registrarId];
      if (!registrar) return { ...item, mode: "error" as const, ok: false, message: "Unknown registrar." };
      if (item.registrarId === "porkbun" && porkbunEnabled()) {
        const r = await porkbunRegister(item.domain, Math.round(item.price * 100), item.years);
        return { ...item, mode: "api" as const, ...r };
      }
      if (item.registrarId === "namecheap" && namecheapEnabled()) {
        const r = await namecheapRegister(item.domain, item.years);
        return { ...item, mode: "api" as const, ...r };
      }
      // No API credentials (or the registrar has no purchase API): hand off to its
      // checkout with the domain pre-filled.
      return { ...item, mode: "handoff" as const, ok: true, url: registrar.searchUrl(item.domain), message: `Opens ${registrar.name} checkout with ${item.domain} pre-filled.` };
    }),
  );
  return NextResponse.json({ results });
}
