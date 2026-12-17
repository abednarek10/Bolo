import { NextResponse } from "next/server";
import { z } from "zod";
import { checkHandles, findUnifiedHandle } from "@/lib/handles/check";
import { DEFAULT_PLATFORMS } from "@/lib/handles/platforms";
import { parseBody } from "@/lib/http";

const Body = z.object({
  handle: z.string().toLowerCase().regex(/^[a-z0-9_.-]{1,40}$/),
  platforms: z.array(z.string().max(20)).max(30).optional(),
  unified: z.boolean().optional(),
});

export async function POST(req: Request) {
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const { handle, platforms = DEFAULT_PLATFORMS, unified } = parsed.data;
  if (unified) return NextResponse.json(await findUnifiedHandle(handle, platforms));
  return NextResponse.json({ checks: await checkHandles(handle, platforms) });
}
