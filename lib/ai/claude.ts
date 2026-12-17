import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";

// Claude is optional: Bolo's deterministic engines run without it, and Claude
// layers deeper ideation, linguistic review and negotiation copy on top.

export const MODEL = process.env.BOLO_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

function getClient(): Anthropic {
  client ??= new Anthropic();
  return client;
}

/**
 * One structured-output call. Returns null (never throws) when AI is unavailable,
 * refused, or returns something that fails validation — callers fall back to the
 * deterministic engines.
 */
export async function structured<T>(opts: {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  jsonSchema: Record<string, unknown>;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<T | null> {
  if (!aiEnabled()) return null;
  try {
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 16000,
      // Server-side fallback: if a safety classifier declines, the API re-runs the
      // request on a fallback model inside the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      output_config: {
        effort: opts.effort ?? "low",
        format: { type: "json_schema", schema: opts.jsonSchema },
      },
      messages: [{ role: "user", content: opts.prompt }],
    });
    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") return null;
    const text = response.content
      .filter((b): b is Extract<typeof b, { type: "text" }> => b.type === "text")
      .map((b) => b.text)
      .join("");
    const parsed = opts.schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch (err) {
    if (err instanceof SyntaxError) return null; // malformed JSON
    if (err instanceof Anthropic.APIError) {
      console.warn(`[bolo] Claude call failed (${err.status ?? "network"}): ${err.message}`);
      return null;
    }
    throw err;
  }
}
