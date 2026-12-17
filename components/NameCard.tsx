"use client";

import type { DomainOffer, NameIdea } from "@/lib/types";
import { Pill, ScoreRing, cx, usd } from "./ui";

export function availabilityTone(o?: DomainOffer): "ok" | "warn" | "bad" | "muted" {
  if (!o) return "muted";
  if (o.availability === "available") return "ok";
  if (o.availability === "likely-available") return "ok";
  if (o.availability === "taken") return "bad";
  if (o.availability === "likely-taken") return "warn";
  return "muted";
}

export function DomainPill({ offer, tld, slug }: { offer?: DomainOffer; tld: string; slug: string }) {
  const tone = availabilityTone(offer);
  const likely = offer?.availability.startsWith("likely");
  const label =
    !offer ? "…" : offer.availability === "available" || offer.availability === "likely-available" ? (offer.best ? usd(offer.best.tco1) : "free") : offer.availability === "taken" ? "taken" : offer.availability === "likely-taken" ? "likely taken" : "?";
  return (
    <Pill
      tone={tone}
      className={cx(!offer && "skeleton border-transparent text-transparent", likely && "border-dashed")}
      title={offer ? `${slug}.${tld} — ${offer.availability}${offer.source === "model" ? " (estimated; verify)" : ` (via ${offer.source.toUpperCase()})`}` : "Checking…"}
    >
      <span className="font-mono">.{tld}</span>
      <span className="opacity-80">{label}</span>
    </Pill>
  );
}

export function NameCard({
  idea,
  tlds,
  offers,
  active,
  starred,
  onOpen,
  onStar,
  index,
}: {
  idea: NameIdea;
  tlds: string[];
  offers: Record<string, DomainOffer>;
  active: boolean;
  starred: boolean;
  onOpen: () => void;
  onStar: () => void;
  index: number;
}) {
  const com = offers[`${idea.slug}.com`];
  const comFree = com && (com.availability === "available" || com.availability === "likely-available");
  return (
    <div
      role="button"
      tabIndex={0}
      data-slug={idea.slug}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      style={{ animationDelay: `${Math.min(index, 20) * 25}ms` }}
      className={cx(
        "group relative animate-rise cursor-pointer rounded-2xl border p-4 transition-all",
        active ? "border-signal/60 bg-ink-850 shadow-[0_0_0_1px_rgb(183_243_74/0.25)]" : "border-ink-700 bg-ink-900/70 hover:border-ink-500 hover:bg-ink-850",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-[22px] font-semibold tracking-tight text-white">{idea.name}</h3>
            {comFree && <span title=".com looks available" className="rounded bg-signal/15 px-1 text-[10px] font-bold uppercase tracking-wider text-signal">.com</span>}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-400">
            <span className="capitalize">{idea.style.replace("-", " ")}</span>
            {idea.pronunciation && <span className="truncate font-mono">/{idea.pronunciation}/</span>}
            {idea.source === "ai" && <span className="text-violet">✦ AI</span>}
          </div>
        </div>
        <ScoreRing value={idea.score.total} grade={idea.score.grade} />
      </div>

      <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-ink-300">{idea.rationale}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {tlds.map((t) => (
          <DomainPill key={t} tld={t} slug={idea.slug} offer={offers[`${idea.slug}.${t}`]} />
        ))}
      </div>

      <button
        type="button"
        aria-label={starred ? "Remove from shortlist" : "Add to shortlist"}
        onClick={(e) => {
          e.stopPropagation();
          onStar();
        }}
        className={cx(
          "absolute right-3 bottom-3 grid size-7 place-items-center rounded-lg text-sm transition",
          starred ? "text-warn" : "text-ink-500 opacity-0 hover:text-ink-200 group-hover:opacity-100 focus:opacity-100",
        )}
      >
        {starred ? "★" : "☆"}
      </button>
    </div>
  );
}
