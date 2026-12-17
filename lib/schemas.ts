import { z } from "zod";

const VIBES = ["bold", "playful", "premium", "technical", "warm", "minimal", "futuristic", "trustworthy"] as const;
const STYLES = ["invented", "real-word", "compound", "blend", "metaphor", "founder-friendly", "classical"] as const;

export const BriefSchema = z.object({
  description: z.string().trim().min(3).max(4000),
  audience: z.string().max(500).optional(),
  keywords: z.array(z.string().max(40)).max(20).optional(),
  vibes: z.array(z.enum(VIBES)).max(8).optional(),
  styles: z.array(z.enum(STYLES)).max(7).optional(),
  avoid: z.array(z.string().max(40)).max(20).optional(),
  tlds: z.array(z.string().regex(/^[a-z]{2,12}$/)).max(12).optional(),
  maxLength: z.number().int().min(3).max(30).optional(),
  budget: z.number().min(0).max(10_000_000).optional(),
  markets: z.array(z.string().max(5)).max(20).optional(),
  count: z.number().int().min(4).max(60).optional(),
});

export const DomainName = z
  .string()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,12}$/, "Invalid domain");
