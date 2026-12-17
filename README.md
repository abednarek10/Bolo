# Bolo

**Name it. Own it. Everywhere.** Bolo is an AI naming agent for founders. In one workspace it
generates names, finds each domain at the lowest true price across seven registrars,
negotiates for taken domains, lines up every social handle, screens trademarks, and produces
a starter brand kit.

![Bolo results](docs/screenshot-results.png)

## What it does

| | |
|---|---|
| **Name ideation** | Built-in engine covers 7 styles: invented, blend, compound, metaphor, real word, short & punchy and classical. With `ANTHROPIC_API_KEY` set, Claude adds names. Each name is scored on pronounceability, radio test, memorability, distinctiveness, length and relevance, and screened for unintended meanings. |
| **Domains at the lowest true price** | Checks every name across your extensions as soon as it's generated. Availability comes from registry RDAP via the IANA bootstrap, then DNS, then a calibrated model, and each result is labelled with its source. Registrars are ranked by **5-year cost**, not the first-year promo. Bolo respects registry minimum terms (.ai = 2 yrs), flags renewal traps and pulls live Porkbun prices. |
| **Alternatives & defence** | get-/try-/-hq variants when the .com is taken, plus a one-click bundle of typo domains. |
| **Acquisition agent** | Valuation range, opening/target/walk-away anchored on public market data, a concession ladder, playbook, marketplace and escrow links, and RDAP expiry/backorder signals. Paste the seller's reply and the agent decides to accept, counter or walk, then drafts your answer. It never reveals your budget. |
| **Handles** | Unified-handle finder (one handle that's free on the most platforms) across 21 platforms. Live checks where public APIs exist; a guided **claim run** handles the rest in minutes. Ready-to-paste bios sized to each platform. |
| **Trademark screen** | Knockout checks: famous marks, sound-alikes, descriptiveness. Likely Nice classes, plus pre-filled USPTO / WIPO / EUIPO / UK IPO searches. |
| **Brand kit** | Monogram marks and lockups, WCAG-checked palettes, design tokens, avatar and favicon PNGs, taglines. |
| **Launch checklist** | SPF/DKIM/DMARC records, Bluesky domain handle, Search Console, entity-name check, intent-to-use filing, EIN, app-store name reservation. Progress is saved. |
| **Unified cart** | One cart across registrars showing "due today" and 5-year TCO. In-app purchase via Porkbun and Namecheap APIs; other registrars hand off with the domain pre-filled. |
| **Speed** | Keyboard-first (`j/k`, `s`, `h`, `1–6`, `/`, `⌘↵`). Name generation is instant with the built-in engine. Everything is saved locally in your browser. |

See **[docs/RESEARCH.md](docs/RESEARCH.md)** for the research behind each feature and its
sources.

## Run it

```bash
npm install
```

```bash
cp .env.example .env.local   # all keys optional
```

```bash
npm run dev                  # http://localhost:3000
```

```bash
npm test                     # 38 unit tests for the engines
```

### Configuration (all optional)

| Variable | Enables |
|---|---|
| `ANTHROPIC_API_KEY` | Claude-powered ideation and negotiation copy (default model `claude-opus-5-5`, override with `BOLO_MODEL`). Requests opt into server-side refusal fallbacks. |
| `PORKBUN_API_KEY`, `PORKBUN_SECRET_API_KEY` | Registrar-confirmed availability, premium pricing, in-app purchase |
| `NAMECHEAP_API_USER`, `NAMECHEAP_API_KEY`, `NAMECHEAP_CLIENT_IP`, `BOLO_REGISTRANT_JSON` | In-app purchase via Namecheap (`NAMECHEAP_SANDBOX=true` by default) |
| `BOLO_LIVE_PURCHASE=true` | Turns off dry-run and places real orders |

Without any keys, Bolo runs fully: built-in naming engine, RDAP/DNS availability, snapshot +
live Porkbun pricing, and registrar handoff checkout.

## Architecture

```
app/                 Next.js App Router UI + API routes
  api/names          brief → scored names (engine + Claude, merged)
  api/domains        domains → availability + registrar quotes (5-yr TCO)
  api/handles        handle → per-platform status, unified-handle finder
  api/negotiate      plan / next move for a taken domain
  api/trademark      knockout screen
  api/checkout       in-app purchase or registrar handoff
lib/
  naming/            lexicon, generator, scoring, Claude ideation
  domains/           RDAP availability, registrar matrix, pricing, valuation, variants
  negotiation/       acquisition agent (deterministic) + Claude polish with guardrail
  handles/           platform rules, live checks, unified handle
  trademark/         knockout screen, Nice classes, search links
  brand/             palettes, SVG marks, bios, DNS records, launch checklist
  purchase/          Porkbun + Namecheap adapters (dry-run by default)
components/          Studio workspace, tabs, cart, claim run
tests/               Vitest suites for every engine
```

Deterministic engines do the work and stay testable. Claude is an optional layer for creative
breadth and tone, and every Claude output is schema-validated with a deterministic fallback.

## Honest limits
- Registrar prices other than Porkbun's are a dated snapshot. They are shown in the UI and
  re-verified by the registrar at checkout.
- X, Instagram, TikTok, LinkedIn and Facebook offer no public username lookup. Bolo estimates
  and links to verify.
- No platform permits automated account creation. The claim run is the fastest compliant path.
- The trademark screen and valuations are decision aids, not legal advice or appraisals.
