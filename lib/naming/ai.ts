import { z } from "zod";
import { structured } from "../ai/claude";
import type { Brief, NameIdea, NameStyle } from "../types";
import { extractKeywords } from "./generator";
import { scoreName, slugify } from "./scoring";

const STYLES: NameStyle[] = ["invented", "real-word", "compound", "blend", "metaphor", "founder-friendly", "classical"];

const Schema = z.object({
  names: z.array(
    z.object({
      name: z.string(),
      style: z.enum(STYLES as [NameStyle, ...NameStyle[]]),
      rationale: z.string(),
      pronunciation: z.string(),
    }),
  ),
});

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["names"],
  properties: {
    names: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "style", "rationale", "pronunciation"],
        properties: {
          name: { type: "string" },
          style: { type: "string", enum: STYLES },
          rationale: { type: "string" },
          pronunciation: { type: "string" },
        },
      },
    },
  },
};

const SYSTEM = `You are Bolo, a senior brand-naming strategist (think Lexicon Branding, Igor) who also understands domain economics.
You propose names a founder can actually own: distinctive, pronounceable on first read, spellable on first hearing, free of unintended meanings in major languages, and unlikely to collide with famous trademarks.
Bias toward names whose exact .com (or the founder's preferred TLD) is plausibly unregistered: invented words, fresh blends and unexpected compounds — not common dictionary words, which are almost always registered.
Never output a famous brand, a near-copy of one, or a name containing a trademarked term.
Rationale: one short sentence explaining the idea and why it fits. Pronunciation: simple respelling like "LOO-mor-uh".`;

export async function aiNames(brief: Brief, exclude: string[] = []): Promise<NameIdea[] | null> {
  const count = Math.min(brief.count ?? 24, 30);
  const prompt = [
    `Product / company description:\n${brief.description}`,
    brief.audience && `Audience: ${brief.audience}`,
    brief.keywords?.length && `Keywords to draw from: ${brief.keywords.join(", ")}`,
    brief.vibes?.length && `Desired feel: ${brief.vibes.join(", ")}`,
    brief.styles?.length && `Preferred name styles: ${brief.styles.join(", ")}`,
    brief.avoid?.length && `Avoid: ${brief.avoid.join(", ")}`,
    brief.maxLength && `Maximum length: ${brief.maxLength} letters`,
    brief.markets?.length && `Must be safe in these languages: ${brief.markets.join(", ")}`,
    brief.tlds?.length && `Preferred domain extensions: ${brief.tlds.map((t) => "." + t).join(", ")}`,
    exclude.length && `Do not repeat any of these already-shown names: ${exclude.slice(0, 120).join(", ")}`,
    `Return ${count} names across a diverse mix of styles. Letters only, no spaces or hyphens.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const result = await structured({ system: SYSTEM, prompt, schema: Schema, jsonSchema, effort: "low" });
  if (!result) return null;

  const keywords = extractKeywords(brief.description, brief.keywords ?? []);
  const seen = new Set(exclude.map(slugify));
  return result.names
    .map((n) => ({ ...n, name: n.name.replace(/[^A-Za-z]/g, "") }))
    .filter((n) => n.name.length >= 3 && !seen.has(slugify(n.name)) && (seen.add(slugify(n.name)), true))
    .map<NameIdea>((n) => ({
      name: n.name.charAt(0).toUpperCase() + n.name.slice(1),
      slug: slugify(n.name),
      style: n.style,
      rationale: n.rationale,
      pronunciation: n.pronunciation,
      source: "ai",
      score: scoreName(n.name, { ...brief, keywords }),
    }));
}
