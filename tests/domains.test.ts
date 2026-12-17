import { describe, expect, it } from "vitest";
import { quotesFor, tco, findRenewalTrap } from "@/lib/domains/pricing";
import { modelCheck, parseRdap, registeredProbability } from "@/lib/domains/availability";
import { estimateValue } from "@/lib/domains/valuation";
import { typoDomains, variantDomains } from "@/lib/domains/variants";

describe("pricing", () => {
  it("computes TCO with registry minimum term", () => {
    expect(tco(10, 20, 5)).toBe(90);
    expect(tco(80, 80, 1, 0, 2)).toBe(160); // .ai is 2 years minimum
  });
  it("ranks .com by 5-year cost, not first-year promo", () => {
    const q = quotesFor("lumora.com");
    expect(q[0].registrar).toBe("Cloudflare");
    const nc = q.find((x) => x.registrarId === "namecheap")!;
    const gd = q.find((x) => x.registrarId === "godaddy")!;
    expect(gd.tco5).toBeGreaterThan(nc.tco5);
    expect(q.every((x, i) => i === 0 || x.tco5 >= q[i - 1].tco5)).toBe(true);
  });
  it("uses live Porkbun prices when available", () => {
    const q = quotesFor("lumora.com", { com: { registration: 9.5, renewal: 9.5 } });
    expect(q[0].registrar).toBe("Porkbun");
    expect(q[0].live).toBe(true);
  });
  it("applies premium price", () => {
    const q = quotesFor("lumora.com", null, 2500);
    expect(q.every((x) => x.register === 2500)).toBe(true);
  });
  it("detects renewal traps", () => {
    const trap = findRenewalTrap(quotesFor("lumora.co"));
    expect(trap).toBeDefined();
    expect(trap!.markupPct).toBeGreaterThan(40);
  });
});

describe("availability", () => {
  it("models dictionary .coms as taken and long invented names as likely free", () => {
    expect(registeredProbability("harbor", "com")).toBeGreaterThan(0.9);
    expect(modelCheck("zentravoqa.com").availability).toBe("likely-available");
    expect(modelCheck("harbor.com").source).toBe("model");
  });
  it("parses RDAP registration data", () => {
    const info = parseRdap({
      status: ["client transfer prohibited", "pending delete"],
      events: [{ eventAction: "registration", eventDate: "2001-01-01T00:00:00Z" }, { eventAction: "expiration", eventDate: "2027-01-01T00:00:00Z" }],
      entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Example Registrar, Inc."]]] }],
    });
    expect(info.registrar).toBe("Example Registrar, Inc.");
    expect(info.expiresAt).toBe("2027-01-01T00:00:00Z");
    expect(info.pendingDelete).toBe(true);
  });
});

describe("valuation + variants", () => {
  it("values short dictionary .coms far above long invented ones", () => {
    expect(estimateValue("harbor.com").mid).toBeGreaterThan(estimateValue("zentravoqa.com").mid * 5);
    expect(estimateValue("lumora.io").mid).toBeLessThan(estimateValue("lumora.com").mid);
  });
  it("generates variant and typo domains", () => {
    expect(variantDomains("lumora")).toContain("getlumora.com");
    const typos = typoDomains("lumora");
    expect(typos.length).toBeGreaterThan(0);
    expect(typos).not.toContain("lumora.com");
  });
});
