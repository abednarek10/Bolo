"use client";

import { useState } from "react";
import { api, type CartItem, type CheckoutResult, type Status } from "./client";
import { Button, Pill, Spinner, cx, usd } from "./ui";

export function CartDrawer({ cart, status, onRemove, onClose, onClear }: { cart: CartItem[]; status: Status | null; onRemove: (d: string) => void; onClose: () => void; onClear: () => void }) {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<CheckoutResult[] | null>(null);
  const today = cart.reduce((s, i) => s + i.price, 0);
  const five = cart.reduce((s, i) => s + i.tco5, 0);
  const byRegistrar = cart.reduce<Record<string, CartItem[]>>((acc, i) => ((acc[i.registrar] ??= []).push(i), acc), {});

  async function checkout() {
    setBusy(true);
    try {
      const r = await api.checkout(cart.map((c) => ({ domain: c.domain, registrarId: c.registrarId, price: c.price / c.years, years: c.years })));
      setResults(r.results);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/50 backdrop-blur-[2px] animate-fade" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md animate-rise flex-col border-l border-ink-700 bg-ink-900" aria-label="Cart">
        <header className="flex items-center justify-between border-b border-ink-700 px-5 py-4">
          <div>
            <div className="font-display text-lg font-semibold">Cart</div>
            <div className="text-xs text-ink-400">One checkout across every registrar</div>
          </div>
          <button onClick={onClose} className="text-ink-400 hover:text-white" aria-label="Close cart">
            ✕
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto scrollbar-thin p-5">
          {!cart.length && <div className="py-16 text-center text-sm text-ink-400">Your cart is empty. Add domains from any name.</div>}
          {Object.entries(byRegistrar).map(([reg, items]) => (
            <section key={reg}>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
                {reg}
                {items[0].registrarId === "porkbun" && status?.porkbun && <Pill tone="ok">in-app purchase</Pill>}
                {items[0].registrarId === "namecheap" && status?.namecheap && <Pill tone="ok">in-app purchase</Pill>}
              </div>
              <div className="overflow-hidden rounded-xl border border-ink-700">
                {items.map((i) => {
                  const r = results?.find((x) => x.domain === i.domain);
                  return (
                    <div key={i.domain} className="flex items-center gap-3 border-t border-ink-700/60 px-3 py-2.5 first:border-t-0">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-white">{i.domain}</div>
                        <div className="text-[11px] text-ink-400">
                          {i.years > 1 ? `${i.years}-yr minimum · ` : ""}renews {usd(i.renew)}/yr · 5-yr {usd(i.tco5)}
                        </div>
                        {r && (
                          <div className={cx("mt-1 text-[11px]", r.ok ? "text-ok" : "text-bad")}>
                            {r.message}
                            {r.url && (
                              <a href={r.url} target="_blank" rel="noreferrer" className="ml-2 underline">
                                Open checkout ↗
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="text-sm tabular-nums">{usd(i.price)}</div>
                      <button onClick={() => onRemove(i.domain)} className="text-ink-500 hover:text-bad" aria-label={`Remove ${i.domain}`}>
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {cart.length > 0 && (
          <footer className="space-y-3 border-t border-ink-700 p-5">
            <div className="flex justify-between text-sm">
              <span className="text-ink-300">Due today</span>
              <span className="font-display text-xl font-semibold tabular-nums">{usd(today)}</span>
            </div>
            <div className="flex justify-between text-xs text-ink-400">
              <span>5-year total cost of ownership</span>
              <span className="tabular-nums">{usd(five)}</span>
            </div>
            {status && !status.livePurchase && (status.porkbun || status.namecheap) && (
              <p className="text-[11px] text-warn">In-app purchases run as a dry run until BOLO_LIVE_PURCHASE=true.</p>
            )}
            <div className="flex gap-2">
              <Button variant="ghost" size="md" onClick={onClear}>
                Clear
              </Button>
              <Button variant="primary" size="md" className="flex-1" onClick={checkout} disabled={busy}>
                {busy ? <Spinner /> : null}
                {results ? "Run checkout again" : `Check out ${cart.length} domain${cart.length > 1 ? "s" : ""}`}
              </Button>
            </div>
            <p className="text-[11px] text-ink-500">
              Registrars with API credentials configured are purchased in-app; the rest open their checkout with the domain pre-filled. Prices are verified again by the registrar at purchase.
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
}
