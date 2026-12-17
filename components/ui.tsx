"use client";

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Button({
  variant = "ghost",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "subtle"; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-6 text-[15px]",
        variant === "primary" && "bg-signal text-ink-950 hover:bg-[#c8ff63] shadow-[0_0_0_1px_rgb(183_243_74/0.4),0_8px_30px_-8px_rgb(183_243_74/0.45)]",
        variant === "ghost" && "text-ink-200 hover:bg-white/5 hover:text-white",
        variant === "outline" && "border border-ink-600 text-ink-100 hover:border-ink-400 hover:bg-white/[0.03]",
        variant === "subtle" && "bg-ink-800 text-ink-100 hover:bg-ink-700 border border-ink-700",
        className,
      )}
    />
  );
}

export function Chip({ active, onClick, children, title }: { active?: boolean; onClick?: () => void; children: ReactNode; title?: string }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
        active ? "border-signal/60 bg-signal/10 text-signal" : "border-ink-600 text-ink-300 hover:border-ink-400 hover:text-ink-100",
      )}
    >
      {children}
    </button>
  );
}

export type Tone = "ok" | "warn" | "bad" | "muted" | "info";
const toneCls: Record<Tone, string> = {
  ok: "bg-ok/10 text-ok border-ok/25",
  warn: "bg-warn/10 text-warn border-warn/25",
  bad: "bg-bad/10 text-bad border-bad/25",
  muted: "bg-white/[0.03] text-ink-300 border-ink-600",
  info: "bg-violet/10 text-violet border-violet/25",
};

export function Pill({ tone = "muted", children, className, title }: { tone?: Tone; children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cx("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none", toneCls[tone], className)}>
      {children}
    </span>
  );
}

export function Dot({ tone }: { tone: Tone }) {
  const c = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", muted: "bg-ink-500", info: "bg-violet" }[tone];
  return <span className={cx("inline-block size-1.5 rounded-full", c)} />;
}

export function ScoreRing({ value, grade, size = 44 }: { value: number; grade?: string; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 78 ? "var(--color-signal)" : value >= 62 ? "var(--color-violet)" : value >= 50 ? "var(--color-warn)" : "var(--color-bad)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={`Bolo score ${value}/100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-ink-700)" strokeWidth="3" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-display text-[13px] font-semibold tabular-nums" aria-label={grade ? `Grade ${grade}` : undefined}>{value}</span>
      </div>
    </div>
  );
}

export function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-28 shrink-0 text-ink-300">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
        <div className="h-full rounded-full bg-gradient-to-r from-violet to-signal" style={{ width: `${value}%`, transition: "width .5s ease" }} />
      </div>
      <span className="w-8 text-right tabular-nums text-ink-200">{value}</span>
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-ink-300">{children}</kbd>;
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cx("inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)} />;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; badge?: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto scrollbar-thin border-b border-ink-700 px-5">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            "relative flex h-11 items-center gap-1.5 px-3 text-sm transition-colors",
            value === t.id ? "text-white" : "text-ink-400 hover:text-ink-200",
          )}
        >
          {t.label}
          {t.badge}
          {value === t.id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-signal" />}
        </button>
      ))}
    </div>
  );
}

export function Copy({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={cx("text-xs text-ink-300 hover:text-white", className)}
      onClick={async () => {
        await navigator.clipboard?.writeText(text).catch(() => {});
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? (
    <div className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 animate-rise rounded-xl border border-ink-600 bg-ink-800/95 px-4 py-2.5 text-sm shadow-2xl backdrop-blur">
      {msg}
    </div>
  ) : null;
  return { toast: setMsg, toastNode: node };
}

export const usd = (n: number, digits = 2) =>
  n >= 1000 ? `$${Math.round(n).toLocaleString("en-US")}` : `$${n.toFixed(n % 1 === 0 && digits === 2 ? 0 : digits)}`;
