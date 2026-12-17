import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody } from "@/lib/http";
import { screenTrademark } from "@/lib/trademark/screen";

const Body = z.object({ name: z.string().min(1).max(60), description: z.string().max(4000).optional() });

export async function POST(req: Request) {
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  return NextResponse.json(screenTrademark(parsed.data.name, parsed.data.description));
}
