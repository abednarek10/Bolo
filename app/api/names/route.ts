import { NextResponse } from "next/server";
import { z } from "zod";
import { aiNames } from "@/lib/naming/ai";
import { generateNames } from "@/lib/naming/generator";
import { parseBody } from "@/lib/http";
import { BriefSchema } from "@/lib/schemas";
import type { NameIdea } from "@/lib/types";

const Body = z.object({ brief: BriefSchema, seed: z.number().int().min(0).max(1e9).optional(), exclude: z.array(z.string().max(40)).max(400).optional() });

export async function POST(req: Request) {
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const { brief, seed = 0, exclude = [] } = parsed.data;

  const [ai, engine] = await Promise.all([aiNames(brief, exclude), Promise.resolve(generateNames(brief, seed))]);
  const seen = new Set(exclude.map((e) => e.toLowerCase()));
  const merged: NameIdea[] = [];
  for (const n of [...(ai ?? []), ...engine]) {
    if (seen.has(n.slug)) continue;
    seen.add(n.slug);
    merged.push(n);
  }
  // AI names lead (they're usually stronger); within each source, best score first.
  merged.sort((a, b) => (a.source === b.source ? b.score.total - a.score.total : a.source === "ai" ? -1 : 1));
  return NextResponse.json({ names: merged.slice(0, brief.count ?? 36), ai: Boolean(ai) });
}
