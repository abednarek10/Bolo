import { NextResponse } from "next/server";
import { z } from "zod";
import { buildOffers } from "@/lib/domains/offers";
import { parseBody } from "@/lib/http";
import { DomainName } from "@/lib/schemas";

const Body = z.object({ domains: z.array(DomainName).min(1).max(120) });

export async function POST(req: Request) {
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const result = await buildOffers([...new Set(parsed.data.domains)]);
  return NextResponse.json(result);
}
