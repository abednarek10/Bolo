"use client";

import { useState } from "react";
import type { Brief, NameStyle, Vibe } from "@/lib/types";
import { Button, Chip, Kbd, Spinner, cx } from "./ui";

const VIBES: Vibe[] = ["bold", "playful", "premium", "technical", "warm", "minimal", "futuristic", "trustworthy"];
const STYLES: { id: NameStyle; label: string; eg: string }[] = [
  { id: "invented", label: "Invented", eg: "Kodak, Zillow" },
  { id: "blend", label: "Blend", eg: "Pinterest, Instagram" },
  { id: "compound", label: "Compound", eg: "Facebook, Mailchimp" },
  { id: "metaphor", label: "Metaphor", eg: "Amazon, Stripe" },
  { id: "real-word", label: "Real word", eg: "Notion, Linear" },
  { id: "founder-friendly", label: "Short & punchy", eg: "Vercel, Retool" },
  { id: "classical", label: "Classical", eg: "Nova, Veritas" },
];
const TLD_OPTIONS = ["com", "ai", "io", "co", "app", "dev", "so", "xyz"];

const EXAMPLES = [
  "An AI copilot that reconciles invoices and bank feeds for small-business accountants",
  "A cozy habit-tracking app for Gen Z that feels like a pet you take care of",
  "Developer tool that turns production errors into failing tests automatically",
  "Direct-to-consumer sparkling tea brand with adaptogens and zero sugar",
];

export function BriefComposer({
  brief,
  onChange,
  onSubmit,
  onCheckName,
  loading,
  compact,
}: {
  brief: Brief;
  onChange: (b: Brief) => void;
  onSubmit: () => void;
  onCheckName: (name: string) => void;
  loading: boolean;
  compact?: boolean;
}) {
  const [advanced, setAdvanced] = useState(!compact);
  const [own, setOwn] = useState("");
  const toggle = <T,>(list: T[] | undefined, v: T) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);

  return (
    <div className={cx("w-full", !compact && "mx-auto max-w-3xl")}>
      <div className="rounded-2xl border border-ink-600 bg-ink-900/80 p-1.5 shadow-2xl shadow-black/40 backdrop-blur focus-within:border-ink-400">
        <textarea
          aria-label="Describe what you're building"
          value={brief.description}
          onChange={(e) => onChange({ ...brief, description: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSubmit();
          }}
          rows={compact ? 4 : 3}
          placeholder="What are you building, and for whom? e.g. “An AI agent that helps founders name their company and buy the domain for the lowest price.”"
          className="w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-relaxed text-ink-100 placeholder:text-ink-400 focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2 px-2 pb-1.5">
          <button type="button" onClick={() => setAdvanced((a) => !a)} className="h-8 rounded-lg px-2 text-xs text-ink-300 hover:bg-white/5 hover:text-white">
            {advanced ? "− Fewer options" : "+ Vibe, style, TLDs, budget"}
          </button>
          <div className="ml-auto flex items-center gap-2">
            {!compact && (
              <span className="hidden text-xs text-ink-400 sm:inline">
                <Kbd>⌘</Kbd> <Kbd>Enter</Kbd>
              </span>
            )}
            <Button variant="primary" size={compact ? "md" : "lg"} onClick={onSubmit} disabled={loading || brief.description.trim().length < 3}>
              {loading ? <Spinner /> : <span aria-hidden>✦</span>}
              {loading ? "Naming…" : compact ? "Regenerate" : "Generate names"}
            </Button>
          </div>
        </div>
      </div>

      {!compact && !brief.description && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} onClick={() => onChange({ ...brief, description: ex })} className="max-w-xs truncate rounded-full border border-ink-700 bg-ink-900/60 px-3 py-1.5 text-xs text-ink-300 hover:border-ink-500 hover:text-white">
              {ex}
            </button>
          ))}
        </div>
      )}

      {advanced && (
        <div className={cx("mt-4 grid gap-4 animate-fade", !compact && "rounded-2xl border border-ink-700 bg-ink-900/50 p-5")}>
          <Field label="Feel">
            {VIBES.map((v) => (
              <Chip key={v} active={brief.vibes?.includes(v)} onClick={() => onChange({ ...brief, vibes: toggle(brief.vibes, v) })}>
                {v}
              </Chip>
            ))}
          </Field>
          <Field label="Style">
            {STYLES.map((s) => (
              <Chip key={s.id} title={s.eg} active={brief.styles?.includes(s.id)} onClick={() => onChange({ ...brief, styles: toggle(brief.styles, s.id) })}>
                {s.label}
              </Chip>
            ))}
          </Field>
          <Field label="Extensions">
            {TLD_OPTIONS.map((t) => (
              <Chip key={t} active={(brief.tlds ?? ["com", "ai", "io"]).includes(t)} onClick={() => onChange({ ...brief, tlds: toggle(brief.tlds ?? ["com", "ai", "io"], t) })}>
                .{t}
              </Chip>
            ))}
          </Field>
          <div className={cx("grid gap-3", compact ? "grid-cols-2" : "sm:grid-cols-4")}>
            <Num label="Max letters" value={brief.maxLength} placeholder="Any" onChange={(v) => onChange({ ...brief, maxLength: v })} />
            <Num label="Domain budget $" value={brief.budget} placeholder="5000" onChange={(v) => onChange({ ...brief, budget: v })} />
            <Text label="Avoid" value={brief.avoid?.join(", ")} placeholder="e.g. ai, tech" onChange={(v) => onChange({ ...brief, avoid: v ? v.split(/\s*,\s*/).filter(Boolean) : undefined })} />
            <Text label="Markets" value={brief.markets?.join(", ")} placeholder="es, de, fr, ja" onChange={(v) => onChange({ ...brief, markets: v ? v.split(/\s*,\s*/).filter(Boolean) : undefined })} />
          </div>
        </div>
      )}

      <form
        className={cx("flex items-center gap-2", compact ? "mt-4" : "mx-auto mt-6 max-w-md")}
        onSubmit={(e) => {
          e.preventDefault();
          if (own.trim()) onCheckName(own.trim());
          setOwn("");
        }}
      >
        <input
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          placeholder="Already have a name? Check it →"
          aria-label="Check a name you already have"
          className="h-9 flex-1 rounded-lg border border-ink-700 bg-ink-900/60 px-3 text-sm placeholder:text-ink-400 focus:border-ink-400 focus:outline-none"
        />
        <Button type="submit" variant="outline" size="sm" disabled={!own.trim()}>
          Check
        </Button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <span className="w-24 shrink-0 pt-1.5 text-xs font-medium uppercase tracking-wider text-ink-400">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Num({ label, value, onChange, placeholder }: { label: string; value?: number; onChange: (v?: number) => void; placeholder?: string }) {
  return (
    <label className="grid gap-1 text-xs text-ink-400">
      {label}
      <input
        type="number"
        min={0}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
        className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-3 text-sm text-ink-100 focus:border-ink-400 focus:outline-none"
      />
    </label>
  );
}

function Text({ label, value, onChange, placeholder }: { label: string; value?: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="grid gap-1 text-xs text-ink-400">
      {label}
      <input
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-3 text-sm text-ink-100 focus:border-ink-400 focus:outline-none"
      />
    </label>
  );
}
