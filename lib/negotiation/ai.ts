import { z } from "zod";
import { structured } from "../ai/claude";
import type { NegotiationPlan, NegotiationTurn } from "../types";

const Schema = z.object({ message: z.string(), reasoning: z.string() });
const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["message", "reasoning"],
  properties: { message: { type: "string" }, reasoning: { type: "string" } },
};

const SYSTEM = `You are Bolo's domain-acquisition negotiator acting for a founder buying a registered domain.
You write short, warm, plain-English emails (under 120 words) from an individual buyer.
Hard rules: never reveal the buyer's budget, walk-away, funding, company or launch timing; never exceed the dollar figure you are given; always propose closing through escrow; never threaten or pressure; no legal claims (e.g. never mention trademark or UDRP unless told).
Keep the exact dollar amount and action you are given — you only improve tone and persuasion.`;

/** Rewrite the deterministic engine's move with Claude, keeping its numbers. */
export async function polishTurn(plan: NegotiationPlan, sellerReply: string, turn: NegotiationTurn): Promise<NegotiationTurn> {
  const prompt = `Domain: ${plan.domain}
Seller's latest reply:
"""
${sellerReply.slice(0, 4000)}
"""
Decided action: ${turn.action}${turn.offer ? ` at exactly $${turn.offer}` : ""}.
Draft to improve:
"""
${turn.message}
"""
Return the improved email body as "message" and one sentence of strategy for the founder as "reasoning".`;
  const out = await structured({ system: SYSTEM, prompt, schema: Schema, jsonSchema, effort: "low", maxTokens: 4000 });
  if (!out) return turn;
  // Guardrail: the polished message must not introduce a different (higher) number.
  const nums = [...out.message.matchAll(/\$\s?([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, "")));
  if (turn.offer && nums.some((n) => n > turn.offer!)) return turn;
  return { ...turn, message: out.message, reasoning: `${turn.reasoning} ${out.reasoning}` };
}
