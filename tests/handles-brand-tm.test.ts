import { describe, expect, it } from "vitest";
import { PLATFORM_BY_ID, validHandle } from "@/lib/handles/platforms";
import { handleVariants } from "@/lib/handles/check";
import { screenTrademark, phoneticKey } from "@/lib/trademark/screen";
import { bios, contrast, launchChecklist, lockupSvg, markSvg, palettes, emailDns } from "@/lib/brand/kit";

describe("handles", () => {
  it("enforces platform rules", () => {
    expect(validHandle(PLATFORM_BY_ID.x, "averyveryverylonghandle")).toBe(false);
    expect(validHandle(PLATFORM_BY_ID.x, "lumora")).toBe(true);
    expect(validHandle(PLATFORM_BY_ID.instagram, "lumora.app")).toBe(true);
    expect(validHandle(PLATFORM_BY_ID.x, "lumora.app")).toBe(false);
  });
  it("produces variants led by the exact handle", () => {
    expect(handleVariants("lumora")[0]).toBe("lumora");
    expect(handleVariants("lumora")).toContain("lumorahq");
  });
});

describe("trademark screen", () => {
  it("blocks famous marks", () => expect(screenTrademark("Googlebase").risk).toBe("high"));
  it("flags sound-alikes", () => expect(phoneticKey("Lyft")).toBe(phoneticKey("Lift")));
  it("clears invented names", () => {
    const r = screenTrademark("Zentravo", "AI analytics dashboard for finance teams");
    expect(r.risk).toBe("low");
    expect(r.niceClasses.map((c) => c.id)).toContain(42);
    expect(r.searches[0].url).toContain("Zentravo");
  });
  it("flags descriptive names", () => expect(screenTrademark("Dashboard", "analytics dashboard").risk).not.toBe("low"));
});

describe("brand kit", () => {
  it("generates accessible palettes", () => {
    const ps = palettes("Lumora", ["technical"]);
    expect(ps).toHaveLength(4);
    for (const p of ps) expect(contrast(p.primary, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
  it("renders valid SVG marks and escapes names", () => {
    const p = palettes("Lumora")[0];
    expect(markSvg("Lumora", "hex", p)).toMatch(/^<svg[\s\S]*<\/svg>$/);
    expect(lockupSvg("A<b>", "circle", p)).toContain("A&lt;b&gt;");
  });
  it("fits bios to platform limits", () => {
    const b = bios("Lumora", "A".repeat(400), "https://lumora.com");
    expect(b.x.length).toBeLessThanOrEqual(160);
    expect(b.tiktok.length).toBeLessThanOrEqual(80);
  });
  it("emits DMARC and a full launch checklist", () => {
    expect(emailDns("lumora.com").some((r) => r.host === "_dmarc")).toBe(true);
    expect(launchChecklist("Lumora", "lumora.com").length).toBeGreaterThan(10);
  });
});
