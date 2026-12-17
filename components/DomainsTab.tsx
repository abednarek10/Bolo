"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { TLDS } from "@/lib/domains/tlds";
import { typoDomains, variantDomains } from "@/lib/domains/variants";
import type { DomainOffer, NameIdea, RegistrarQuote } from "@/lib/types";
import type { CartItem } from "./client";
import { availabilityTone } from "./NameCard";
import { Button, Dot, Pill, Spinner, cx, usd } from "./ui";

export function toCartItem(o: DomainOffer, q: RegistrarQuote): CartItem {
  return {
    domain: o.domain,
    registrarId: q.registrarId,
    registrar: q.registrar,
    price: q.register + q.renew * (q.minYears - 1),
    renew: q.renew,
    years: q.minYears,
    tco5: q.tco5,
  };
}

const isFree = (o?: DomainOffer) => o && (o.availability === "available" || o.availability === "likely-available");

function sourceLabel(o: DomainOffer) {
  if (o.source === "rdap") return "Verified via registry RDAP";
  if (o.source === "registrar") return "Verified with registrar API";
  if (o.source === "dns") return "DNS check (high confidence)";
  return `Estimated (${Math.round(o.confidence * 100)}% confidence) — live check unavailable`;
}

export function DomainsTab({
  idea,
  offers,
  ensureOffers,
  inCart,
  addToCart,
  onNegotiate,
  preferred = ["com"],
}: {
  preferred?: string[];
  idea: NameIdea;
  offers: Record<string, DomainOffer>;
  ensureOffers: (domains: string[]) => Promise<void>;
  inCart: (domain: string) => boolean;
  addToCart: (item: CartItem) => void;
  onNegotiate: (o: DomainOffer) => void;
}) {
  const main = useMemo(() => TLDS.map((t) => `${idea.slug}.${t.tld}`), [idea.slug]);
  const variants = useMemo(() => variantDomains(idea.slug).slice(0, 10), [idea.slug]);
  const typos = useMemo(() => typoDomains(idea.slug), [idea.slug]);
  const [expanded, setExpanded] = useState<string | null>(`${idea.slug}.com`);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setExpanded(`${idea.slug}.com`);
    ensureOffers([...main, ...variants, ...typos]).finally(() => setLoading(false));
  }, [idea.slug, main, variants, typos, ensureOffers]);

  const mainOffers = main.map((d) => offers[d]).filter(Boolean);
  const bestOverall = mainOffers
    .filter((o) => isFree(o) && o.best)
    .sort((a, b) => {
      // .com first, then the founder's chosen extensions in order, then consumer trust, then 5-year cost.
      const rank = (o: DomainOffer) => (o.tld === "com" ? -1 : preferred.includes(o.tld) ? preferred.indexOf(o.tld) : 100);
      const ta = TLDS.find((t) => t.tld === a.tld)?.trust ?? 40;
      const tb = TLDS.find((t) => t.tld === b.tld)?.trust ?? 40;
      return rank(a) - rank(b) || tb - ta || a.best!.tco5 - b.best!.tco5;
    })[0];
  const comTaken = offers[`${idea.slug}.com`]?.availability === "taken" || offers[`${idea.slug}.com`]?.availability === "likely-taken";
  const freeTypos = typos.map((d) => offers[d]).filter((o) => isFree(o) && o.best) as DomainOffer[];

  return (
    <div className="space-y-6 p-5">
      {bestOverall?.best ? (
        <div className="rounded-2xl border border-signal/30 bg-gradient-to-br from-signal/10 to-transparent p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-signal">Bolo recommends</div>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="font-display text-2xl font-semibold text-white">{bestOverall.domain}</div>
              <div className="mt-1 text-sm text-ink-300">
                at <b className="text-white">{bestOverall.best.registrar}</b> — {usd(bestOverall.best.tco1)} today · {usd(bestOverall.best.tco5)} over 5 years
                {bestOverall.renewalTrap && (
                  <span className="text-ink-400"> (vs {usd(bestOverall.renewalTrap.firstYear)} first year at {bestOverall.renewalTrap.registrar}, renewing at {usd(bestOverall.renewalTrap.renew)})</span>
                )}
              </div>
            </div>
            <Button variant="primary" onClick={() => addToCart(toCartItem(bestOverall, bestOverall.best!))} disabled={inCart(bestOverall.domain)}>
              {inCart(bestOverall.domain) ? "In cart ✓" : "Add to cart"}
            </Button>
          </div>
        </div>
      ) : loading ? (
        <div className="skeleton h-24 rounded-2xl" />
      ) : null}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Every extension · lowest true price</h4>
          {loading && <Spinner className="text-ink-400" />}
        </div>
        <div className="overflow-hidden rounded-xl border border-ink-700">
          <table className="w-full text-sm">
            <thead className="bg-ink-850 text-left text-[11px] uppercase tracking-wider text-ink-400">
              <tr>
                <th className="px-3 py-2 font-medium">Domain</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">Best 5-yr</th>
                <th className="px-3 py-2 text-right font-medium">Today</th>
                <th className="w-24 px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {TLDS.map((t) => {
                const d = `${idea.slug}.${t.tld}`;
                const o = offers[d];
                const open = expanded === d;
                return (
                  <Fragment key={d}>
                    <tr className={cx("border-t border-ink-700/70 transition-colors", open ? "bg-ink-850" : "hover:bg-white/[0.02]")}>
                      <td className="px-3 py-2.5">
                        <button className="text-left" onClick={() => setExpanded(open ? null : d)}>
                          <span className="font-medium text-white">{idea.slug}</span>
                          <span className="font-mono text-ink-300">.{t.tld}</span>
                        </button>
                        <div className="text-[11px] text-ink-400">{t.caveat ?? t.signal}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        {o ? (
                          <span className="inline-flex items-center gap-1.5 text-xs" title={sourceLabel(o)}>
                            <Dot tone={availabilityTone(o)} />
                            <span className={cx(o.availability.startsWith("likely") && "text-ink-300")}>{o.availability.replace("-", " ")}</span>
                            {o.premium && <Pill tone="warn">premium</Pill>}
                            {o.source === "model" && <span className="text-ink-500">est.</span>}
                          </span>
                        ) : (
                          <span className="skeleton inline-block h-3 w-16 rounded" />
                        )}
                      </td>
                      <td className="hidden px-3 py-2.5 text-xs text-ink-300 sm:table-cell">{o?.best ? `${o.best.registrar} · ${usd(o.best.tco5)}` : "—"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{o?.best ? usd(o.best.tco1) : "—"}</td>
                      <td className="px-3 py-2.5 text-right">
                        {o && isFree(o) && o.best ? (
                          <Button size="sm" variant={inCart(d) ? "subtle" : "outline"} disabled={inCart(d)} onClick={() => addToCart(toCartItem(o, o.best!))}>
                            {inCart(d) ? "✓" : "Add"}
                          </Button>
                        ) : o && (o.availability === "taken" || o.availability === "likely-taken") ? (
                          <Button size="sm" variant="ghost" onClick={() => onNegotiate(o)}>
                            Acquire →
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                    {open && o && (
                      <tr className="bg-ink-850">
                        <td colSpan={5} className="px-3 pb-4">
                          <RegistrarMatrix offer={o} inCart={inCart} addToCart={addToCart} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-ink-500">
          Solid dots are verified against the registry (RDAP) or registrar; “est.” means the live check was unavailable and Bolo&apos;s availability model was used — verify before buying.
        </p>
      </section>

      {comTaken && (
        <section>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">.com taken? Strong alternatives</h4>
          <div className="flex flex-wrap gap-2">
            {variants.map((d) => {
              const o = offers[d];
              return (
                <button
                  key={d}
                  disabled={!o || !isFree(o) || inCart(d)}
                  onClick={() => o?.best && addToCart(toCartItem(o, o.best))}
                  className={cx(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition",
                    o && isFree(o) ? "border-ok/30 text-ink-100 hover:bg-ok/10" : "border-ink-700 text-ink-500",
                  )}
                >
                  <Dot tone={availabilityTone(o)} />
                  {d}
                  {o?.best && isFree(o) && <span className="text-ink-400">{inCart(d) ? "✓" : usd(o.best.tco1)}</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-ink-500">Prefix/suffix domains work best when the brand is said without them (“Get Dropbox” → dropbox.com later). Plan to acquire the exact match as you grow.</p>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Defensive bundle · typos</h4>
          {freeTypos.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => freeTypos.forEach((o) => !inCart(o.domain) && addToCart(toCartItem(o, o.best!)))}>
              Add {freeTypos.length} for {usd(freeTypos.reduce((s, o) => s + o.best!.tco1, 0))}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-ink-300">
          {typos.map((d) => (
            <span key={d} className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-2 py-1">
              <Dot tone={availabilityTone(offers[d])} /> {d}
            </span>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink-500">Typo domains catch mistyped email and traffic, and stop phishers impersonating you. Forward them to your main domain.</p>
      </section>
    </div>
  );
}

function RegistrarMatrix({ offer, inCart, addToCart }: { offer: DomainOffer; inCart: (d: string) => boolean; addToCart: (i: CartItem) => void }) {
  if (offer.availability === "taken") {
    const r = offer.registration;
    return (
      <div className="grid gap-1 pt-2 text-xs text-ink-300">
        <div>Registered{r?.registrar ? ` at ${r.registrar}` : ""}{r?.createdAt ? ` since ${new Date(r.createdAt).getFullYear()}` : ""}.</div>
        {r?.expiresAt && <div>Expires {new Date(r.expiresAt).toLocaleDateString()}{r.pendingDelete ? " — pending delete: backorder it!" : ""}.</div>}
        <div className="text-ink-500">Use “Acquire →” to get a valuation, an offer strategy and a negotiation agent.</div>
      </div>
    );
  }
  if (!offer.quotes.length) return <div className="pt-2 text-xs text-ink-400">No registrar in Bolo&apos;s network sells this extension yet.</div>;
  return (
    <div className="pt-2">
      <table className="w-full text-xs">
        <thead className="text-left text-ink-500">
          <tr>
            <th className="py-1 font-medium">Registrar</th>
            <th className="py-1 text-right font-medium">1st yr</th>
            <th className="py-1 text-right font-medium">Renews</th>
            <th className="py-1 text-right font-medium">5-yr total</th>
            <th className="py-1" />
          </tr>
        </thead>
        <tbody>
          {offer.quotes.map((q, i) => (
            <tr key={q.registrarId} className="border-t border-ink-700/50">
              <td className="py-1.5">
                <span className={cx("font-medium", i === 0 ? "text-signal" : "text-ink-100")}>{q.registrar}</span>
                {i === 0 && <Pill tone="ok" className="ml-1.5">lowest</Pill>}
                {q.live && <Pill tone="info" className="ml-1.5" title="Price from the registrar's live API">live</Pill>}
                {q.apiPurchase && <Pill className="ml-1.5" title="Bolo can buy in-platform with API keys">in-app</Pill>}
                {q.minYears > 1 && <span className="ml-1.5 text-ink-500">{q.minYears}-yr min</span>}
              </td>
              <td className="py-1.5 text-right tabular-nums">{usd(q.register)}</td>
              <td className={cx("py-1.5 text-right tabular-nums", q.renew > q.register * 1.4 && "text-warn")}>{usd(q.renew)}</td>
              <td className="py-1.5 text-right font-medium tabular-nums">{usd(q.tco5)}</td>
              <td className="py-1.5 pl-2 text-right">
                <button className="text-ink-300 hover:text-white disabled:text-ink-600" disabled={inCart(offer.domain)} onClick={() => addToCart(toCartItem(offer, q))}>
                  {inCart(offer.domain) ? "in cart" : "add"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {offer.renewalTrap && (
        <p className="mt-2 text-[11px] text-warn">
          Renewal trap: {offer.renewalTrap.registrar} renews at {usd(offer.renewalTrap.renew)} — {offer.renewalTrap.markupPct}% above its first-year price.
        </p>
      )}
    </div>
  );
}
