"use client";

import { useEffect, useState } from "react";
import { emailDns, launchChecklist } from "@/lib/brand/kit";
import type { NameIdea, TrademarkReport } from "@/lib/types";
import { api } from "./client";
import { Bar, Button, Copy, Pill, cx } from "./ui";

export function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

export function OverviewTab({ idea, description }: { idea: NameIdea; description: string }) {
  const [tm, setTm] = useState<TrademarkReport | null>(null);
  useEffect(() => {
    setTm(null);
    api.trademark(idea.name, description).then(setTm).catch(() => {});
  }, [idea.name, description]);
  const s = idea.score;

  return (
    <div className="space-y-6 p-5">
      <section className="rounded-2xl border border-ink-700 bg-ink-850 p-4">
        <p className="text-[15px] leading-relaxed text-ink-100">{idea.rationale}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => speak(idea.name)}>
            🔊 Hear it
          </Button>
          <Button size="sm" variant="ghost" onClick={() => speak(`Check out ${idea.name} dot com. That's ${idea.slug.split("").join(" ")} dot com.`)}>
            Radio test
          </Button>
          {idea.pronunciation && <span className="font-mono text-xs text-ink-400">/{idea.pronunciation}/</span>}
        </div>
      </section>

      <section>
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Name quality · {s.total}/100</h4>
        <div className="grid gap-2">
          <Bar label="Pronounceable" value={s.pronounceability} />
          <Bar label="Radio test" value={s.radioTest} />
          <Bar label="Memorable" value={s.memorability} />
          <Bar label="Distinctive" value={s.distinctiveness} />
          <Bar label="Length" value={s.length} />
          <Bar label="Relevance" value={s.relevance} />
        </div>
        {s.flags.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-warn">
            {s.flags.map((f) => (
              <li key={f}>⚠ {f}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Trademark knockout screen</h4>
          {tm && <Pill tone={tm.risk === "low" ? "ok" : tm.risk === "moderate" ? "warn" : "bad"}>{tm.risk} risk</Pill>}
        </div>
        {tm ? (
          <div className="space-y-3">
            <ul className="space-y-1 text-sm text-ink-200">
              {tm.findings.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-1.5">
              {tm.niceClasses.map((c) => (
                <Pill key={c.id} tone="info" title={c.label}>
                  Class {c.id} · {c.label}
                </Pill>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {tm.searches.map((x) => (
                <a key={x.name} href={x.url} target="_blank" rel="noreferrer" className="rounded-lg border border-ink-700 px-2.5 py-1 text-xs text-ink-300 hover:border-ink-500 hover:text-white">
                  {x.name} ↗
                </a>
              ))}
            </div>
            <p className="text-[11px] text-ink-500">A first-pass screen, not legal advice. Run a full clearance search in your classes before you invest in the brand.</p>
          </div>
        ) : (
          <div className="skeleton h-20 rounded-xl" />
        )}
      </section>
    </div>
  );
}

export function LaunchTab({ idea, domain, done, toggle }: { idea: NameIdea; domain: string; done: Record<string, boolean>; toggle: (id: string) => void }) {
  const items = launchChecklist(idea.name, domain);
  const groups = [...new Set(items.map((i) => i.group))];
  const complete = items.filter((i) => done[`${idea.slug}:${i.id}`]).length;
  return (
    <div className="space-y-6 p-5">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
          <div className="h-full bg-signal transition-all" style={{ width: `${(complete / items.length) * 100}%` }} />
        </div>
        <span className="text-xs tabular-nums text-ink-300">
          {complete}/{items.length}
        </span>
      </div>
      {groups.map((g) => (
        <section key={g}>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">{g}</h4>
          <div className="grid gap-2">
            {items
              .filter((i) => i.group === g)
              .map((i) => {
                const k = `${idea.slug}:${i.id}`;
                return (
                  <label key={i.id} className={cx("flex cursor-pointer gap-3 rounded-xl border px-3 py-2.5 transition", done[k] ? "border-ink-700 bg-ink-900/40 opacity-60" : "border-ink-700 bg-ink-900/70 hover:border-ink-500")}>
                    <input type="checkbox" checked={!!done[k]} onChange={() => toggle(k)} className="mt-1 accent-[#b7f34a]" />
                    <div className="min-w-0 flex-1">
                      <div className={cx("text-sm font-medium", done[k] ? "text-ink-400 line-through" : "text-white")}>{i.title}</div>
                      <div className="text-xs text-ink-400">{i.detail}</div>
                    </div>
                    {i.url && (
                      <a href={i.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="self-center text-xs text-ink-400 hover:text-white">
                        Open ↗
                      </a>
                    )}
                  </label>
                );
              })}
          </div>
        </section>
      ))}
      <section>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">DNS records for {domain}</h4>
        <div className="overflow-hidden rounded-xl border border-ink-700">
          {emailDns(domain).map((r) => (
            <div key={r.type + r.host} className="grid grid-cols-[56px_120px_1fr_auto] items-start gap-3 border-t border-ink-700/60 px-3 py-2 text-xs first:border-t-0">
              <span className="font-mono text-violet">{r.type}</span>
              <span className="truncate font-mono text-ink-200">{r.host}</span>
              <div className="min-w-0">
                <div className="break-all font-mono text-ink-100">{r.value}</div>
                <div className="text-ink-500">{r.why}</div>
              </div>
              <Copy text={r.value} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
