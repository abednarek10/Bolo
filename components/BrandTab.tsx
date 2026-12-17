"use client";

import { useMemo, useState } from "react";
import { FONT_PAIRS, MARK_SHAPES, type MarkShape, contrast, lockupSvg, markSvg, palettes, taglines } from "@/lib/brand/kit";
import type { NameIdea, Vibe } from "@/lib/types";
import { Chip, Copy, cx } from "./ui";

function download(filename: string, content: string, type = "image/svg+xml") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadPng(filename: string, svg: string, size: number) {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: Math.round((size * img.height) / img.width) || size });
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/png");
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
}

export function BrandTab({ idea, vibes, description }: { idea: NameIdea; vibes: Vibe[]; description: string }) {
  const ps = useMemo(() => palettes(idea.name, vibes), [idea.name, vibes]);
  const [pi, setPi] = useState(0);
  const [shape, setShape] = useState<MarkShape>("squircle");
  const [font, setFont] = useState(0);
  const p = ps[pi];
  const mark = markSvg(idea.name, shape, p, 512, FONT_PAIRS[font].heading);
  const lockLight = lockupSvg(idea.name, shape, p, font, false);
  const lockDark = lockupSvg(idea.name, shape, p, font, true);
  const tags = taglines(idea.name, description || idea.rationale);
  const tokens = `:root {\n  --brand-primary: ${p.primary};\n  --brand-accent: ${p.accent};\n  --brand-ink: ${p.ink};\n  --brand-paper: ${p.paper};\n  --brand-muted: ${p.muted};\n  --brand-font: ${FONT_PAIRS[font].heading};\n}`;

  return (
    <div className="space-y-6 p-5">
      <section className="grid gap-3 sm:grid-cols-[160px_1fr]">
        <div className="aspect-square overflow-hidden rounded-3xl border border-ink-700 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: mark }} />
        <div className="grid gap-3">
          <div className="overflow-hidden rounded-2xl border border-ink-700 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: lockLight }} />
          <div className="overflow-hidden rounded-2xl border border-ink-700 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: lockDark }} />
        </div>
      </section>

      <section className="grid gap-3">
        <Row label="Mark">
          {MARK_SHAPES.map((s) => (
            <Chip key={s} active={shape === s} onClick={() => setShape(s)}>
              {s}
            </Chip>
          ))}
        </Row>
        <Row label="Type">
          {FONT_PAIRS.map((f, i) => (
            <Chip key={f.id} active={font === i} onClick={() => setFont(i)}>
              <span style={{ fontFamily: f.heading }}>{f.label}</span>
            </Chip>
          ))}
        </Row>
        <Row label="Palette">
          {ps.map((x, i) => (
            <button key={x.name} onClick={() => setPi(i)} aria-pressed={pi === i} className={cx("flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs", pi === i ? "border-signal/60 text-signal" : "border-ink-600 text-ink-300")}>
              <span className="flex">
                {[x.primary, x.accent, x.ink].map((c) => (
                  <span key={c} className="-ml-1 size-3.5 rounded-full border border-black/30 first:ml-0" style={{ background: c }} />
                ))}
              </span>
              {x.name}
            </button>
          ))}
        </Row>
      </section>

      <section>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Palette · WCAG-checked</h4>
        <div className="grid grid-cols-5 gap-2">
          {(["primary", "accent", "ink", "paper", "muted"] as const).map((k) => (
            <div key={k} className="overflow-hidden rounded-xl border border-ink-700">
              <div className="h-14" style={{ background: p[k] }} />
              <div className="p-2 text-[11px]">
                <div className="text-ink-300">{k}</div>
                <div className="font-mono text-white">{p[k]}</div>
                {k === "primary" && <div className="text-ink-500">{contrast(p.primary, "#ffffff")}:1 on white</div>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        <DL onClick={() => download(`${idea.slug}-mark.svg`, mark)}>Mark .svg</DL>
        <DL onClick={() => downloadPng(`${idea.slug}-avatar-1024.png`, mark, 1024)}>Avatar 1024px .png</DL>
        <DL onClick={() => downloadPng(`${idea.slug}-favicon-64.png`, mark, 64)}>Favicon .png</DL>
        <DL onClick={() => download(`${idea.slug}-lockup.svg`, lockLight)}>Lockup light .svg</DL>
        <DL onClick={() => download(`${idea.slug}-lockup-dark.svg`, lockDark)}>Lockup dark .svg</DL>
        <DL onClick={() => download(`${idea.slug}-tokens.css`, tokens, "text/css")}>Design tokens .css</DL>
      </section>

      <section>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Taglines</h4>
        <div className="grid gap-2">
          {tags.map((t) => (
            <div key={t} className="flex items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-900/60 px-3 py-2 text-sm text-ink-200">
              <span>{t}</span>
              <Copy text={t} />
            </div>
          ))}
        </div>
      </section>
      <p className="text-[11px] text-ink-500">Starter identity to launch with today — the marks are original geometric monograms generated for your name. Commission a designer before you scale.</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-16 shrink-0 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-400">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function DL({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="rounded-lg border border-ink-600 px-3 py-1.5 text-xs text-ink-200 hover:border-ink-400 hover:text-white">
      ↓ {children}
    </button>
  );
}
