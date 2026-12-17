import { describe, expect, it } from "vitest";
import { nextMove, parsePrice, planNegotiation } from "@/lib/negotiation/engine";

describe("negotiation agent", () => {
  const plan = planNegotiation({ domain: "lumora.com", budget: 6000 });

  it("builds a coherent plan", () => {
    expect(plan.opening).toBeLessThan(plan.target);
    expect(plan.target).toBeLessThanOrEqual(plan.walkAway);
    expect(plan.walkAway).toBeLessThanOrEqual(6000);
    expect(plan.steps[0]).toBe(plan.opening);
    expect(plan.steps.every((s, i) => i === 0 || s > plan.steps[i - 1])).toBe(true);
    expect(plan.firstMessage.body).not.toMatch(/6,?000/); // never leak budget
  });

  it("parses prices in common formats", () => {
    expect(parsePrice("I'd take $4,500 for it")).toBe(4500);
    expect(parsePrice("Make it 3.2k and it's yours")).toBe(3200);
    expect(parsePrice("USD 12000 firm")).toBe(12000);
    expect(parsePrice("not for sale")).toBeUndefined();
  });

  it("accepts at or below target", () => {
    const t = nextMove(plan, `ok, $${plan.target}`, [plan.opening]);
    expect(t.action).toBe("accept");
  });

  it("counters inside walk-away without exceeding it", () => {
    const t = nextMove(plan, `$${plan.walkAway}`, [plan.opening]);
    expect(t.action).toBe("counter");
    expect(t.offer!).toBeLessThanOrEqual(plan.walkAway);
    expect(t.offer!).toBeGreaterThan(plan.opening);
  });

  it("walks away from absurd asks", () => {
    expect(nextMove(plan, "$250,000 firm", [plan.opening]).action).toBe("walk");
  });

  it("asks for a number when none is given", () => {
    expect(nextMove(plan, "maybe, what are you offering?", []).action).toBe("clarify");
  });

  it("never plans above budget even with a high ask", () => {
    const p = planNegotiation({ domain: "harbor.com", budget: 2000, askingPrice: 90000 });
    expect(p.walkAway).toBeLessThanOrEqual(2000);
  });

  it("prioritises backorder when pending delete", () => {
    const p = planNegotiation({ domain: "lumora.com", budget: 1000, registration: { pendingDelete: true } });
    expect(p.tactics[0]).toMatch(/backorder/i);
  });
});
