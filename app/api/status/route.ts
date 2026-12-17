import { NextResponse } from "next/server";
import { aiEnabled, MODEL } from "@/lib/ai/claude";
import { porkbunEnabled } from "@/lib/purchase/porkbun";
import { namecheapEnabled } from "@/lib/purchase/namecheap";
import { PRICE_SNAPSHOT_DATE } from "@/lib/domains/registrars";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    ai: aiEnabled(),
    model: aiEnabled() ? MODEL : null,
    porkbun: porkbunEnabled(),
    namecheap: namecheapEnabled(),
    livePurchase: process.env.BOLO_LIVE_PURCHASE === "true",
    priceSnapshot: PRICE_SNAPSHOT_DATE,
  });
}
