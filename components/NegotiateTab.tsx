"use client";

import { useEffect, useState } from "react";
import type { DomainOffer, NegotiationPlan, NegotiationTurn } from "@/lib/types";
import { api, type NegotiationInputClient } from "./client";
import { Button, Copy, Pill, Spinner, cx, usd } from "./ui";

interface Thread {
  role: "you" | "seller" | "agent";
  text: string;
  offer?: number;
  action?: NegotiationTurn["action"];
}

export function NegotiateTab({ offer, takenOptions, budget, onPick }: { offer?: DomainOffer; takenOptions: DomainOffer[]; budget?: number; onPick: (o: DomainOffer) => void }) {
  const [b, setB] = useState(budget ?? 5000);
  const [ask, setAsk] = useState<number | undefined>();
  const [urgency, setUrgency] = useState<"low" | "normal" | "high">("normal");
  const [plan, setPlan] = useState<NegotiationPlan | null>(null);
  const [thread, setThread] = useState<Thread[]>([]);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  const input = (): NegotiationInputClient | null =>
    offer
      ? {
          domain: offer.domain,
          budget: b,
          askingPrice: ask,
          urgency,
          registration: offer.registration ? { expiresAt: offer.registration.expiresAt, pendingDelete: offer.registration.pendingDelete, registrar: offer.registration.registrar } : undefined,
        }
      : null;

  useEffect(() => {
    const i = input();
    if (!i) return;
    setThread([]);
    api.plan(i).then((r) => setPlan(r.plan)).catch(() => setPlan(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offer?.domain, b, ask, urgency]);

  if (!offer) {
    return (
      <div className="p-5">
        <div className="rounded-2xl border border-ink-700 bg-ink-850 p-5 text-sm text-ink-300">
          <div className="font-display text-lg font-semibold text-white">Acquisition agent</div>
          <p className="mt-1">Pick a registered domain to value it, plan an offer strategy and negotiate with the owner.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {takenOptions.length ? (
              takenOptions.map((o) => (
                <Button key={o.domain} size="sm" variant="outline" onClick={() => onPick(o)}>
                  {o.domain}
                </Button>
              ))
            ) : (
              <span className="text-ink-500">None of this name&apos;s domains appear to be taken — just buy one in the Domains tab.</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  const offersMade = thread.filter((t) => t.role === "you" && t.offer).map((t) => t.offer!);

  async function send() {
    const i = input();
    if (!i || !reply.trim()) return;
    const sellerText = reply.trim();
    setThread((t) => [...t, { role: "seller", text: sellerText }]);
    setReply("");
    setBusy(true);
    try {
      const r = await api.reply(i, sellerText, offersMade.length ? offersMade : [plan?.opening ?? 0]);
      setThread((t) => [...t, { role: "agent", text: r.turn.reasoning, action: r.turn.action }, { role: "you", text: r.turn.message, offer: r.turn.offer }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 p-5">
      <div className="flex flex-wrap items-center gap-2">
        {takenOptions.map((o) => (
          <button key={o.domain} onClick={() => onPick(o)} className={cx("rounded-lg border px-2.5 py-1 text-xs", o.domain === offer.domain ? "border-signal/50 text-signal" : "border-ink-700 text-ink-300 hover:text-white")}>
            {o.domain}
          </button>
        ))}
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-xs text-ink-400">
          Your max budget (private)
          <input type="number" value={b} min={0} onChange={(e) => setB(Number(e.target.value) || 0)} className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-3 text-sm text-white focus:outline-none focus:border-ink-400" />
        </label>
        <label className="grid gap-1 text-xs text-ink-400">
          Listed price (if any)
          <input type="number" value={ask ?? ""} placeholder="e.g. 4995" min={0} onChange={(e) => setAsk(e.target.value ? Number(e.target.value) : undefined)} className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-3 text-sm text-white focus:outline-none focus:border-ink-400" />
        </label>
        <label className="grid gap-1 text-xs text-ink-400">
          Urgency
          <select value={urgency} onChange={(e) => setUrgency(e.target.value as typeof urgency)} className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-3 text-sm text-white focus:outline-none">
            <option value="low">Low — can wait</option>
            <option value="normal">Normal</option>
            <option value="high">High — launching soon</option>
          </select>
        </label>
      </section>

      {plan ? (
        <>
          <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Est. value", `${usd(plan.valuation.low)}–${usd(plan.valuation.high)}`],
              ["Open at", usd(plan.opening)],
              ["Target", usd(plan.target)],
              ["Walk away", usd(plan.walkAway)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-ink-700 bg-ink-850 p-3">
                <div className="text-[11px] uppercase tracking-wider text-ink-400">{k}</div>
                <div className="mt-1 font-display text-lg font-semibold tabular-nums text-white">{v}</div>
              </div>
            ))}
          </section>

          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Concession ladder</h4>
            <div className="flex items-center gap-1">
              {plan.steps.map((s, i) => (
                <div key={i} className="flex-1">
                  <div className="h-1.5 rounded-full bg-gradient-to-r from-violet to-signal" style={{ opacity: 0.4 + (i / plan.steps.length) * 0.6 }} />
                  <div className="mt-1 text-center text-[11px] tabular-nums text-ink-300">{usd(s)}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Playbook</h4>
            <ul className="space-y-1.5 text-sm text-ink-200">
              {plan.tactics.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="text-signal">→</span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-2 text-[11px] text-ink-500">Valuation factors: {plan.valuation.factors.join(" · ")}</div>
          </section>

          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Where to reach the owner</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {plan.channels.map((c) => (
                <a key={c.name} href={c.url} target="_blank" rel="noreferrer" className="rounded-xl border border-ink-700 bg-ink-900/60 p-3 hover:border-ink-500">
                  <div className="text-sm font-medium text-white">{c.name} ↗</div>
                  <div className="text-[11px] text-ink-400">{c.note}</div>
                </a>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-ink-700 bg-ink-850">
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
              <div className="text-sm font-medium text-white">Negotiation thread</div>
              <Pill tone="info">agent</Pill>
            </div>
            <div className="space-y-3 p-4">
              <Message role="you" text={`Subject: ${plan.firstMessage.subject}\n\n${plan.firstMessage.body}`} offer={plan.opening} />
              {thread.map((t, i) => (
                <Message key={i} {...t} />
              ))}
              {busy && (
                <div className="flex items-center gap-2 text-xs text-ink-400">
                  <Spinner /> Agent is drafting your counter…
                </div>
              )}
            </div>
            <div className="border-t border-ink-700 p-3">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && send()}
                rows={2}
                placeholder="Paste the seller's reply (e.g. “I'd let it go for $8,500”) — the agent decides accept / counter / walk and drafts your answer."
                className="w-full resize-none rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm placeholder:text-ink-500 focus:border-ink-400 focus:outline-none"
              />
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="primary" onClick={send} disabled={busy || !reply.trim()}>
                  Get next move
                </Button>
              </div>
            </div>
          </section>

          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Close safely</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {plan.escrow.map((e) => (
                <a key={e.name} href={e.url} target="_blank" rel="noreferrer" className="rounded-xl border border-ink-700 bg-ink-900/60 p-3 hover:border-ink-500">
                  <div className="text-sm font-medium text-white">{e.name} ↗</div>
                  <div className="text-[11px] text-ink-400">{e.note}</div>
                </a>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="skeleton h-40 rounded-2xl" />
      )}
    </div>
  );
}

function Message({ role, text, offer, action }: Thread) {
  if (role === "agent")
    return (
      <div className="rounded-xl border border-violet/25 bg-violet/5 px-3 py-2 text-xs text-ink-200">
        <span className="mr-2 font-semibold uppercase tracking-wider text-violet">{action}</span>
        {text}
      </div>
    );
  return (
    <div className={cx("max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm", role === "you" ? "ml-auto bg-ink-700 text-ink-100" : "bg-ink-900 text-ink-200 border border-ink-700")}>
      <div className="mb-1 flex items-center justify-between gap-4 text-[10px] uppercase tracking-wider text-ink-400">
        <span>{role === "you" ? `You${offer ? ` · ${usd(offer)}` : ""}` : "Seller"}</span>
        {role === "you" && <Copy text={text} />}
      </div>
      <p className="whitespace-pre-line">{text}</p>
    </div>
  );
}
