import { NextResponse } from "next/server";
import { z } from "zod";
import { nextMove, planNegotiation } from "@/lib/negotiation/engine";
import { polishTurn } from "@/lib/negotiation/ai";
import { parseBody } from "@/lib/http";
import { DomainName } from "@/lib/schemas";

const Input = z.object({
  domain: DomainName,
  budget: z.number().min(0).max(10_000_000),
  askingPrice: z.number().min(0).max(100_000_000).optional(),
  urgency: z.enum(["low", "normal", "high"]).optional(),
  registration: z
    .object({ expiresAt: z.string().optional(), pendingDelete: z.boolean().optional(), registrar: z.string().optional() })
    .optional(),
});

const Body = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("plan"), input: Input }),
  z.object({
    mode: z.literal("reply"),
    input: Input,
    sellerReply: z.string().min(1).max(8000),
    offersMade: z.array(z.number()).max(20).default([]),
  }),
]);

export async function POST(req: Request) {
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const body = parsed.data;
  const plan = planNegotiation(body.input);
  if (body.mode === "plan") return NextResponse.json({ plan });
  const turn = await polishTurn(plan, body.sellerReply, nextMove(plan, body.sellerReply, body.offersMade));
  return NextResponse.json({ plan, turn });
}
