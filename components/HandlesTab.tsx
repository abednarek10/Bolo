"use client";

import { useEffect, useState } from "react";
import { PLATFORMS, PLATFORM_BY_ID, DEFAULT_PLATFORMS } from "@/lib/handles/platforms";
import { bios } from "@/lib/brand/kit";
import type { HandleCheck, HandleStatus, NameIdea } from "@/lib/types";
import { api } from "./client";
import { Button, Chip, Copy, Dot, Spinner, cx, type Tone } from "./ui";

export const statusTone = (s?: HandleStatus): Tone =>
  !s ? "muted" : s === "available" || s === "likely-available" ? "ok" : s === "taken" ? "bad" : s === "likely-taken" ? "warn" : s === "invalid" ? "bad" : "muted";

export function HandlesTab({
  idea,
  description,
  domain,
  platforms,
  setPlatforms,
  claimed,
  onClaimRun,
}: {
  idea: NameIdea;
  description: string;
  domain: string;
  platforms: string[];
  setPlatforms: (p: string[]) => void;
  claimed: Record<string, boolean>;
  onClaimRun: (handle: string, checks: HandleCheck[]) => void;
}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.unified>> | null>(null);
  const [handle, setHandle] = useState(idea.slug);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setData(null);
    api
      .unified(idea.slug, platforms)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setHandle(d.best.handle);
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [idea.slug, platforms]);

  const current = data?.all.find((a) => a.handle === handle) ?? data?.best;
  const b = bios(idea.name, description || `${idea.name}`, `https://${domain}`);

  return (
    <div className="space-y-6 p-5">
      <section className="rounded-2xl border border-ink-700 bg-ink-850 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Unified handle</div>
            <div className="mt-1 font-display text-2xl font-semibold text-white">@{handle}</div>
            <div className="mt-1 text-sm text-ink-300">
              {current ? (
                <>
                  Free on <b className="text-white">{current.free}</b> of {current.checks.length} platforms — one identical handle everywhere.
                </>
              ) : (
                "Finding the handle that's free on the most platforms…"
              )}
            </div>
          </div>
          <Button variant="primary" disabled={!current} onClick={() => current && onClaimRun(handle, current.checks)}>
            ⚡ Start claim run
          </Button>
        </div>
        {data && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {data.all.map((v) => (
              <Chip key={v.handle} active={v.handle === handle} onClick={() => setHandle(v.handle)}>
                @{v.handle} <span className="ml-1 opacity-60">{v.free}/{v.checks.length}</span>
              </Chip>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Platforms</h4>
          {loading && <Spinner className="text-ink-400" />}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {(current?.checks ?? platforms.map((id) => ({ platformId: id, platform: PLATFORM_BY_ID[id]?.name ?? id }) as Partial<HandleCheck>)).map((c) => (
            <div key={c.platformId} className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-900/60 px-3 py-2.5">
              <Dot tone={statusTone(c.status)} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-white">{c.platform}</span>
                  {claimed[`${c.platformId}:${handle}`] && <span className="text-[11px] text-signal">claimed ✓</span>}
                </div>
                <div className="truncate text-[11px] text-ink-400">
                  {c.status ? (
                    <>
                      {c.status.replace("-", " ")}
                      {c.source === "model" && " · estimate"}
                      {c.source === "live" && " · live check"}
                      {c.note && ` · ${c.note}`}
                    </>
                  ) : (
                    <span className="skeleton inline-block h-2.5 w-20 rounded" />
                  )}
                </div>
              </div>
              {c.profileUrl && (
                <a href={c.profileUrl} target="_blank" rel="noreferrer" className="text-xs text-ink-400 hover:text-white" title="Verify the profile page">
                  verify ↗
                </a>
              )}
            </div>
          ))}
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-ink-400 hover:text-ink-200">Choose platforms ({platforms.length})</summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <Chip key={p.id} active={platforms.includes(p.id)} onClick={() => setPlatforms(platforms.includes(p.id) ? platforms.filter((x) => x !== p.id) : [...platforms, p.id])}>
                {p.name}
              </Chip>
            ))}
            <Chip onClick={() => setPlatforms(DEFAULT_PLATFORMS)}>Reset</Chip>
          </div>
        </details>
        <p className="mt-2 text-[11px] text-ink-500">
          Live checks use public APIs (GitHub, npm, PyPI, crates.io, Bluesky, Reddit). X, Instagram and TikTok don&apos;t offer a public lookup, so Bolo estimates and links to verify in one click. No platform allows automated sign-up — the claim run gets you through all of them in minutes.
        </p>
      </section>

      <section>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Ready-to-paste bios</h4>
        <div className="grid gap-2">
          {Object.entries(b).map(([k, v]) => (
            <div key={k} className={cx("rounded-xl border border-ink-700 bg-ink-900/60 p-3")}>
              <div className="mb-1 flex items-center justify-between text-[11px] uppercase tracking-wider text-ink-400">
                <span>
                  {k} · {v.length} chars
                </span>
                <Copy text={v} />
              </div>
              <p className="whitespace-pre-line text-sm text-ink-200">{v}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ClaimRun({
  handle,
  checks,
  bio,
  email,
  claimed,
  setClaimed,
  onClose,
}: {
  handle: string;
  checks: HandleCheck[];
  bio: string;
  email: string;
  claimed: Record<string, boolean>;
  setClaimed: (key: string, v: boolean) => void;
  onClose: () => void;
}) {
  const queue = checks.filter((c) => c.status !== "invalid" && c.status !== "taken");
  const [i, setI] = useState(() => Math.max(0, queue.findIndex((c) => !claimed[`${c.platformId}:${handle}`])));
  const c = queue[i];
  const done = queue.filter((q) => claimed[`${q.platformId}:${handle}`]).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4 backdrop-blur-sm animate-fade" onClick={onClose}>
      <div className="w-full max-w-lg animate-rise rounded-3xl border border-ink-600 bg-ink-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Claim run">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-signal">Claim run · @{handle}</div>
          <button onClick={onClose} className="text-ink-400 hover:text-white" aria-label="Close">
            ✕
          </button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-700">
          <div className="h-full bg-signal transition-all" style={{ width: `${(done / Math.max(1, queue.length)) * 100}%` }} />
        </div>
        <div className="mt-1 text-xs text-ink-400">
          {done} of {queue.length} claimed
        </div>

        {c ? (
          <div className="mt-6">
            <div className="font-display text-3xl font-semibold text-white">{c.platform}</div>
            <ol className="mt-4 space-y-3 text-sm text-ink-200">
              <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-850 px-3 py-2">
                <span>
                  1. Username <b className="font-mono text-white">{handle}</b>
                </span>
                <Copy text={handle} />
              </li>
              <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-850 px-3 py-2">
                <span className="truncate">
                  2. Sign-up email <b className="font-mono text-white">{email}</b>
                </span>
                <Copy text={email} />
              </li>
              <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-850 px-3 py-2">
                <span className="truncate">3. Bio</span>
                <Copy text={bio} />
              </li>
            </ol>
            {c.note && <p className="mt-3 text-xs text-ink-400">Tip: {c.note}</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={async () => {
                  await navigator.clipboard?.writeText(handle).catch(() => {});
                  window.open(c.claimUrl, "_blank", "noopener");
                }}
              >
                Copy handle & open {c.platform} ↗
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setClaimed(`${c.platformId}:${handle}`, true);
                  setI((x) => Math.min(queue.length, x + 1));
                }}
              >
                Mark claimed → next
              </Button>
              <Button variant="ghost" onClick={() => setI((x) => Math.min(queue.length, x + 1))}>
                Skip
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 text-center">
            <div className="text-4xl">🎉</div>
            <div className="mt-2 font-display text-2xl font-semibold">@{handle} is yours.</div>
            <p className="mt-2 text-sm text-ink-300">Turn on 2FA everywhere and store the logins in a shared password-manager vault.</p>
            <Button className="mt-6" variant="primary" onClick={onClose}>
              Done
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
