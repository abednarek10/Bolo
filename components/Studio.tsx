"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_PLATFORMS } from "@/lib/handles/platforms";
import { scoreName, slugify } from "@/lib/naming/scoring";
import { bios } from "@/lib/brand/kit";
import type { Brief, DomainOffer, HandleCheck, NameIdea } from "@/lib/types";
import { BrandTab } from "./BrandTab";
import { BriefComposer } from "./BriefComposer";
import { CartDrawer } from "./CartDrawer";
import { api, type CartItem, type Status } from "./client";
import { DomainsTab } from "./DomainsTab";
import { ClaimRun, HandlesTab } from "./HandlesTab";
import { DomainPill, NameCard } from "./NameCard";
import { NegotiateTab } from "./NegotiateTab";
import { LaunchTab, OverviewTab, speak } from "./OverviewTab";
import { Button, Kbd, Pill, ScoreRing, Spinner, Tabs, cx, useToast, usd } from "./ui";

type Tab = "overview" | "domains" | "handles" | "negotiate" | "brand" | "launch";
type Sort = "score" | "price" | "length";

const STORE_KEY = "bolo:v1";
const EMPTY_BRIEF: Brief = { description: "", vibes: ["bold", "minimal"], tlds: ["com", "ai", "io"] };

function usePersistent<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${STORE_KEY}:${key}`);
      if (raw) setV(JSON.parse(raw) as T);
    } catch {}
    loaded.current = true;
  }, [key]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(`${STORE_KEY}:${key}`, JSON.stringify(v));
    } catch {}
  }, [key, v]);
  return [v, setV];
}

export default function Studio() {
  const [brief, setBrief] = usePersistent<Brief>("brief", EMPTY_BRIEF);
  const [names, setNames] = usePersistent<NameIdea[]>("names", []);
  const [shortlist, setShortlist] = usePersistent<string[]>("shortlist", []);
  const [cart, setCart] = usePersistent<CartItem[]>("cart", []);
  const [claimed, setClaimedMap] = usePersistent<Record<string, boolean>>("claimed", {});
  const [checklist, setChecklist] = usePersistent<Record<string, boolean>>("checklist", {});
  const [platforms, setPlatforms] = usePersistent<string[]>("platforms", DEFAULT_PLATFORMS);
  const [offers, setOffers] = useState<Record<string, DomainOffer>>({});
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [seed, setSeed] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [negotiating, setNegotiating] = useState<DomainOffer | undefined>();
  const [cartOpen, setCartOpen] = useState(false);
  const [compare, setCompare] = useState(false);
  const [claimRun, setClaimRun] = useState<{ handle: string; checks: HandleCheck[] } | null>(null);
  const [filter, setFilter] = useState("");
  const [onlyCom, setOnlyCom] = useState(false);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [sort, setSort] = useState<Sort>("score");
  const [error, setError] = useState<string | null>(null);
  const { toast, toastNode } = useToast();
  const inflight = useRef(new Set<string>());
  const searchRef = useRef<HTMLInputElement>(null);

  const tlds = brief.tlds?.length ? brief.tlds.slice(0, 4) : ["com", "ai", "io"];

  useEffect(() => {
    api.status().then(setStatus).catch(() => {});
  }, []);

  const ensureOffers = useCallback(async (domains: string[]) => {
    const need = domains.filter((d) => !inflight.current.has(d));
    if (!need.length) return;
    need.forEach((d) => inflight.current.add(d));
    for (let i = 0; i < need.length; i += 120) {
      const chunk = need.slice(i, i + 120);
      try {
        const r = await api.domains(chunk);
        setOffers((prev) => {
          const next = { ...prev };
          for (const o of r.offers) next[o.domain] = o;
          return next;
        });
      } catch {
        chunk.forEach((d) => inflight.current.delete(d));
      }
    }
  }, []);

  // Check card domains whenever the visible name set changes.
  useEffect(() => {
    if (names.length) void ensureOffers(names.flatMap((n) => tlds.map((t) => `${n.slug}.${t}`)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names, tlds.join(",")]);

  async function generate() {
    if (brief.description.trim().length < 3) return;
    setLoading(true);
    setError(null);
    setSelected(null);
    try {
      const r = await api.names({ ...brief, count: 36 }, seed);
      setNames((prev) => [...prev.filter((n) => shortlist.includes(n.slug)), ...r.names.filter((n) => !shortlist.includes(n.slug))]);
      setSeed((s) => s + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function more() {
    setMoreLoading(true);
    try {
      const r = await api.names({ ...brief, count: 24 }, seed, names.map((n) => n.slug));
      setNames((prev) => [...prev, ...r.names]);
      setSeed((s) => s + 1);
    } finally {
      setMoreLoading(false);
    }
  }

  function checkOwn(name: string) {
    const slug = slugify(name);
    if (!slug) return;
    const existing = names.find((n) => n.slug === slug);
    if (!existing) {
      const idea: NameIdea = { name: name.charAt(0).toUpperCase() + name.slice(1), slug, style: "real-word", rationale: "Your name — checked across domains, handles and trademarks.", source: "engine", score: scoreName(name, brief) };
      setNames((prev) => [idea, ...prev]);
    }
    setSelected(slug);
    setTab("domains");
  }

  const visible = useMemo(() => {
    let list = names;
    const q = filter.trim().toLowerCase();
    if (q) list = list.filter((n) => n.slug.includes(q) || n.style.includes(q) || n.rationale.toLowerCase().includes(q));
    if (onlyStarred) list = list.filter((n) => shortlist.includes(n.slug));
    if (onlyCom) list = list.filter((n) => ["available", "likely-available"].includes(offers[`${n.slug}.com`]?.availability ?? ""));
    const price = (n: NameIdea) => Math.min(...tlds.map((t) => offers[`${n.slug}.${t}`]?.best?.tco5 ?? Infinity));
    return [...list].sort((a, b) => (sort === "score" ? b.score.total - a.score.total : sort === "length" ? a.slug.length - b.slug.length : price(a) - price(b)));
  }, [names, filter, onlyStarred, onlyCom, shortlist, offers, sort, tlds]);

  const idea = names.find((n) => n.slug === selected) ?? null;
  const star = (slug: string) => setShortlist((s) => (s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug]));
  const inCart = useCallback((d: string) => cart.some((c) => c.domain === d), [cart]);
  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((c) => (c.some((x) => x.domain === item.domain) ? c : [...c, item]));
      toast(`${item.domain} added · ${usd(item.price)} at ${item.registrar}`);
    },
    [setCart, toast],
  );

  const primaryDomain = idea
    ? (["com", ...tlds].map((t) => offers[`${idea.slug}.${t}`]).find((o) => o && (o.availability === "available" || o.availability === "likely-available"))?.domain ?? `${idea.slug}.com`)
    : "";
  const takenForIdea = idea ? Object.values(offers).filter((o) => o.domain.split(".")[0] === idea.slug && (o.availability === "taken" || o.availability === "likely-taken")) : [];

  // Keyboard: j/k move, enter open, s star, esc close, / search, h hear it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select") || claimRun || cartOpen) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (!visible.length) return;
      const idx = visible.findIndex((n) => n.slug === selected);
      if (e.key === "j" || e.key === "ArrowDown") {
        const n = visible[Math.min(visible.length - 1, idx + 1)];
        setSelected(n.slug);
        document.querySelector(`[data-slug="${n.slug}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } else if (e.key === "k" || e.key === "ArrowUp") {
        const n = visible[Math.max(0, idx - 1)];
        setSelected(n.slug);
        document.querySelector(`[data-slug="${n.slug}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } else if (e.key === "s" && selected) star(selected);
      else if (e.key === "h" && idea) speak(idea.name);
      else if (e.key === "Escape") setSelected(null);
      else if (selected && /^[1-6]$/.test(e.key)) setTab((["overview", "domains", "handles", "negotiate", "brand", "launch"] as Tab[])[Number(e.key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, selected, claimRun, cartOpen, idea]);

  const hasResults = names.length > 0;

  return (
    <div className="bg-grid min-h-dvh">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-ink-800/80 bg-ink-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
          <button onClick={() => { setSelected(null); }} className="flex items-center gap-2" aria-label="Bolo home">
            <span className="grid size-7 place-items-center rounded-lg bg-signal font-display text-sm font-bold text-ink-950">b</span>
            <span className="font-display text-lg font-semibold tracking-tight">bolo</span>
          </button>
          <div className="hidden items-center gap-1.5 md:flex">
            <Pill tone={status?.ai ? "info" : "muted"} title={status?.ai ? `Claude (${status.model}) is generating and negotiating alongside the engine` : "Running Bolo's built-in naming engine. Add ANTHROPIC_API_KEY for Claude-powered ideation."}>
              {status?.ai ? "✦ Claude on" : "Engine mode"}
            </Pill>
            <Pill title={`Registrar price snapshot ${status?.priceSnapshot ?? ""}; Porkbun refreshed live`}>7 registrars compared</Pill>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {shortlist.length > 0 && (
              <Button size="sm" variant={compare ? "subtle" : "ghost"} onClick={() => setCompare((c) => !c)}>
                ★ Compare {shortlist.length}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setCartOpen(true)} aria-label={`Cart, ${cart.length} items`}>
              Cart
              {cart.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-signal px-1 text-[11px] font-bold text-ink-950">{cart.length}</span>}
            </Button>
          </div>
        </div>
      </header>

      {!hasResults ? (
        <Hero brief={brief} setBrief={setBrief} generate={generate} checkOwn={checkOwn} loading={loading} error={error} />
      ) : (
        <main className="mx-auto grid max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_1fr]">
          <aside className="lg:sticky lg:top-20 lg:h-[calc(100dvh-6rem)] lg:overflow-y-auto scrollbar-thin">
            <BriefComposer compact brief={brief} onChange={setBrief} onSubmit={generate} onCheckName={checkOwn} loading={loading} />
            <div className="mt-6 hidden space-y-1.5 text-xs text-ink-400 lg:block">
              <div className="flex justify-between"><span>Navigate</span><span><Kbd>j</Kbd> <Kbd>k</Kbd></span></div>
              <div className="flex justify-between"><span>Shortlist</span><Kbd>s</Kbd></div>
              <div className="flex justify-between"><span>Hear it</span><Kbd>h</Kbd></div>
              <div className="flex justify-between"><span>Switch tabs</span><span><Kbd>1</Kbd>–<Kbd>6</Kbd></span></div>
              <div className="flex justify-between"><span>Search</span><Kbd>/</Kbd></div>
            </div>
          </aside>

          <section className="min-w-0">
            {compare ? (
              <CompareView names={names.filter((n) => shortlist.includes(n.slug))} offers={offers} tlds={tlds} onOpen={(s) => { setSelected(s); setCompare(false); }} onStar={star} />
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <input
                    ref={searchRef}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter names…  /"
                    className="h-9 w-48 rounded-lg border border-ink-700 bg-ink-900/70 px-3 text-sm placeholder:text-ink-500 focus:border-ink-400 focus:outline-none"
                  />
                  <FilterToggle on={onlyCom} set={setOnlyCom}>.com free</FilterToggle>
                  <FilterToggle on={onlyStarred} set={setOnlyStarred}>★ Shortlist</FilterToggle>
                  <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 rounded-lg border border-ink-700 bg-ink-900/70 px-2 text-sm text-ink-200 focus:outline-none" aria-label="Sort">
                    <option value="score">Best score</option>
                    <option value="price">Lowest 5-yr price</option>
                    <option value="length">Shortest</option>
                  </select>
                  <span className="ml-auto text-xs text-ink-400">
                    {visible.length} names · {Object.values(offers).filter((o) => o.availability === "available" || o.availability === "likely-available").length} open domains found
                  </span>
                </div>
                {error && <div className="mb-4 rounded-xl border border-bad/30 bg-bad/10 px-4 py-2 text-sm text-bad">{error}</div>}
                <div className={cx("grid gap-3", idea ? "md:grid-cols-1 xl:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4")}>
                  {loading
                    ? Array.from({ length: 9 }, (_, i) => <div key={i} className="skeleton h-40 rounded-2xl" />)
                    : visible.map((n, i) => (
                        <NameCard key={n.slug} index={i} idea={n} tlds={tlds} offers={offers} active={n.slug === selected} starred={shortlist.includes(n.slug)} onOpen={() => { setSelected(n.slug); setTab("overview"); }} onStar={() => star(n.slug)} />
                      ))}
                </div>
                {!loading && (
                  <div className="mt-6 flex justify-center">
                    <Button variant="outline" onClick={more} disabled={moreLoading}>
                      {moreLoading ? <Spinner /> : "↻"} More names
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      )}

      {/* Detail panel */}
      {idea && (
        <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[680px] animate-rise flex-col border-l border-ink-700 bg-ink-900/95 shadow-2xl backdrop-blur-xl" aria-label={`${idea.name} details`}>
          <header className="flex items-start gap-4 px-5 pt-5 pb-3">
            <ScoreRing value={idea.score.total} grade={idea.score.grade} size={52} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-3xl font-semibold tracking-tight text-white">{idea.name}</h2>
                <button onClick={() => star(idea.slug)} className={cx("text-xl", shortlist.includes(idea.slug) ? "text-warn" : "text-ink-500 hover:text-ink-200")} aria-label="Toggle shortlist">
                  {shortlist.includes(idea.slug) ? "★" : "☆"}
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {tlds.map((t) => (
                  <DomainPill key={t} tld={t} slug={idea.slug} offer={offers[`${idea.slug}.${t}`]} />
                ))}
              </div>
            </div>
            <button onClick={() => setSelected(null)} className="text-ink-400 hover:text-white" aria-label="Close details">
              ✕
            </button>
          </header>
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "domains", label: "Domains" },
              { id: "handles", label: "Handles" },
              { id: "negotiate", label: "Negotiate", badge: takenForIdea.length ? <span className="size-1.5 rounded-full bg-warn" /> : undefined },
              { id: "brand", label: "Brand kit" },
              { id: "launch", label: "Launch" },
            ]}
          />
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {tab === "overview" && <OverviewTab idea={idea} description={brief.description} />}
            {tab === "domains" && (
              <DomainsTab
                idea={idea}
                preferred={tlds}
                offers={offers}
                ensureOffers={ensureOffers}
                inCart={inCart}
                addToCart={addToCart}
                onNegotiate={(o) => {
                  setNegotiating(o);
                  setTab("negotiate");
                }}
              />
            )}
            {tab === "handles" && (
              <HandlesTab
                idea={idea}
                description={brief.description}
                domain={primaryDomain}
                platforms={platforms}
                setPlatforms={setPlatforms}
                claimed={claimed}
                onClaimRun={(handle, checks) => setClaimRun({ handle, checks })}
              />
            )}
            {tab === "negotiate" && (
              <NegotiateTab
                offer={negotiating && negotiating.domain.split(".")[0] === idea.slug ? negotiating : takenForIdea.find((o) => o.tld === "com")}
                takenOptions={takenForIdea}
                budget={brief.budget}
                onPick={setNegotiating}
              />
            )}
            {tab === "brand" && <BrandTab idea={idea} vibes={brief.vibes ?? []} description={brief.description} />}
            {tab === "launch" && <LaunchTab idea={idea} domain={primaryDomain} done={checklist} toggle={(k) => setChecklist((c) => ({ ...c, [k]: !c[k] }))} />}
          </div>
        </aside>
      )}

      {cartOpen && <CartDrawer cart={cart} status={status} onClose={() => setCartOpen(false)} onRemove={(d) => setCart((c) => c.filter((x) => x.domain !== d))} onClear={() => setCart([])} />}
      {claimRun && idea && (
        <ClaimRun
          handle={claimRun.handle}
          checks={claimRun.checks}
          bio={bios(idea.name, brief.description, `https://${primaryDomain}`).x}
          email={`social@${primaryDomain}`}
          claimed={claimed}
          setClaimed={(k, v) => setClaimedMap((c) => ({ ...c, [k]: v }))}
          onClose={() => setClaimRun(null)}
        />
      )}
      {toastNode}
    </div>
  );
}

function FilterToggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button onClick={() => set(!on)} aria-pressed={on} className={cx("h-9 rounded-lg border px-3 text-sm transition", on ? "border-signal/50 bg-signal/10 text-signal" : "border-ink-700 text-ink-300 hover:text-white")}>
      {children}
    </button>
  );
}

function Hero({ brief, setBrief, generate, checkOwn, loading, error }: { brief: Brief; setBrief: (b: Brief) => void; generate: () => void; checkOwn: (n: string) => void; loading: boolean; error: string | null }) {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-16 pb-24 sm:pt-24">
      <div className="text-center">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900/60 px-3 py-1 text-xs text-ink-300">
          <span className="size-1.5 rounded-full bg-signal" /> Names · Domains · Handles · Trademark · Brand — one flow
        </div>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-white sm:text-7xl">
          Name it. Own it.
          <br />
          <span className="bg-gradient-to-r from-violet via-[#c4b5fd] to-signal bg-clip-text text-transparent">Everywhere.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-ink-300">
          Describe your product. Bolo generates names you can actually own, finds the domain at the lowest <em>true</em> price across seven registrars, negotiates for the taken ones, and lines up every social handle — in minutes.
        </p>
      </div>
      <div className="mt-10">
        <BriefComposer brief={brief} onChange={setBrief} onSubmit={generate} onCheckName={checkOwn} loading={loading} />
        {error && <div className="mx-auto mt-4 max-w-3xl rounded-xl border border-bad/30 bg-bad/10 px-4 py-2 text-sm text-bad">{error}</div>}
      </div>
      <div className="mx-auto mt-16 grid max-w-4xl gap-3 sm:grid-cols-3">
        {[
          ["Lowest true price", "Ranks registrars by 5-year cost — not the $0.01 first-year promo that renews at $23."],
          ["Taken? Negotiate.", "Valuation, anchor and walk-away, plus an agent that drafts every counter-offer."],
          ["Every handle, one run", "Finds the one handle free on the most platforms, then walks you through claiming them all."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl border border-ink-700 bg-ink-900/50 p-4">
            <div className="font-display font-semibold text-white">{t}</div>
            <div className="mt-1 text-sm text-ink-400">{d}</div>
          </div>
        ))}
      </div>
    </main>
  );
}

function CompareView({ names, offers, tlds, onOpen, onStar }: { names: NameIdea[]; offers: Record<string, DomainOffer>; tlds: string[]; onOpen: (s: string) => void; onStar: (s: string) => void }) {
  if (!names.length) return <div className="py-20 text-center text-ink-400">Star names to compare them side by side.</div>;
  const rows: [string, (n: NameIdea) => React.ReactNode][] = [
    ["Score", (n) => <span className="font-display text-lg font-semibold">{n.score.total}</span>],
    ["Style", (n) => <span className="capitalize">{n.style.replace("-", " ")}</span>],
    ["Length", (n) => `${n.slug.length} letters · ${n.score.syllables} syll.`],
    ...tlds.map((t) => [`.${t}`, (n: NameIdea) => <DomainPill tld={t} slug={n.slug} offer={offers[`${n.slug}.${t}`]} />] as [string, (n: NameIdea) => React.ReactNode]),
    ["Pronounceable", (n) => n.score.pronounceability],
    ["Radio test", (n) => n.score.radioTest],
    ["Distinctive", (n) => n.score.distinctiveness],
    ["Flags", (n) => (n.score.flags.length ? <span className="text-warn">{n.score.flags.length}</span> : <span className="text-ok">none</span>)],
  ];
  return (
    <div className="overflow-x-auto rounded-2xl border border-ink-700 bg-ink-900/70">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="w-36" />
            {names.map((n) => (
              <th key={n.slug} className="px-4 py-3 text-left">
                <button onClick={() => onOpen(n.slug)} className="font-display text-xl font-semibold text-white hover:text-signal">
                  {n.name}
                </button>
                <button onClick={() => onStar(n.slug)} className="ml-2 text-warn" aria-label="Remove from shortlist">
                  ★
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, fn]) => (
            <tr key={label} className="border-t border-ink-700/70">
              <td className="px-4 py-2.5 text-xs uppercase tracking-wider text-ink-400">{label}</td>
              {names.map((n) => (
                <td key={n.slug} className="px-4 py-2.5 text-ink-200">
                  {fn(n)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
