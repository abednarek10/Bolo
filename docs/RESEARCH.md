# Bolo — research brief: what founders need when naming a company

Research done December 2026 from public data and primary sources (registry reports, registrar
documentation, platform policies, practitioner write-ups). Each finding maps to a Bolo feature.
Sources are listed at the end; vendor sources are marked as such.

## 1. The market reality

| Signal | Figure | Source |
|---|---|---|
| Registered domains, all TLDs | **411.6M** at end of Q3 2026 (+8.7% YoY) | Verisign DNIB |
| .com registrations | **166.6M** at 30 June 2026, up ~5.6M in H1 2026 | Verisign DNIB |
| Median aftermarket sale | **$18.87** (Q2 2026); 88.9% of sales under $50 | Dynadot Q2 2026 report |
| Average marketplace sale | **≈ $2,750** | Sedo Global Domain Report 2026 |
| .com share of $5k+ sales | **60%** | Dynadot Q2 2026 |

**Takeaway.** Short, pronounceable .coms are close to exhausted. Founders will often face
either (a) an invented or longer name with an open .com, (b) a different extension, or
(c) an aftermarket purchase. Bolo is designed around all three paths.

## 2. Founder pain points → gaps → what Bolo does

### P1. "Every good name is taken": ideation without availability is wasted work
Practitioner guides repeatedly note that founders who check domains *after* falling in love
with a name lose weeks, and that a free .com is now rare.
**Gap.** Name generators produce lists; registrars check one domain at a time.
**Bolo.** Ideation and availability run in one pass. Every generated name is checked against
your chosen extensions immediately. The engine prefers name shapes (invented words, fresh
blends) that are more likely to have open domains, and the Claude prompt explicitly
optimises for ownability.

### P2. The "$0.01 domain" renewal trap
Five-year cost of a .com (Porkbun's calculator, competitor prices from tldes.com, checked
2026-10-13; vendor source): **Cloudflare $52.30 · Porkbun $55.40 · Namecheap $85.90 · GoDaddy $105.95**.
Reviewers report GoDaddy .com renewals around $22.99/yr after promotional first years.
Independent roundups disagree on exact renewal figures, so prices change and must be checked
live.
**Gap.** Search results rank by first-year price. Renewal pricing is hidden in footnotes.
**Bolo.** Ranks seven registrars by **5-year total cost of ownership**. It respects registry
minimum terms (.ai = 2 years), flags any registrar whose renewal is more than 40% above its
own first-year price, and refreshes Porkbun prices live from its public pricing API.

### P3. Availability checks that lie
WHOIS has been replaced by RDAP. A naive "404 = available" check is wrong when IANA's
bootstrap file doesn't list an RDAP server for that TLD.
**Bolo.** Checks RDAP through the IANA bootstrap and only trusts a 404 from a listed server.
It falls back to DNS-over-HTTPS, then to a calibrated statistical model. The UI marks each
result with its evidence source. Modelled results show as "likely" with a dashed outline,
never as fact. With Porkbun keys, availability and premium pricing are confirmed at the
registrar.

### P4. The taken domain: no one helps you negotiate
Aftermarket prices vary enormously: a median of about $19 versus an average of about $2,750.
Founders overpay because they reveal funding, anchor high and pay outside escrow.
**Gap.** Marketplaces list prices; nobody runs the negotiation for the buyer.
**Bolo's acquisition agent:**
- Produces a valuation range calibrated on the public anchors above, then sets an opening
  offer, a target and a walk-away that never exceed your private budget.
- Plans a concession ladder with shrinking steps.
- Gives a playbook: buy as an individual, never reveal budget or funding, use escrow, offer
  payment plans.
- Turns RDAP expiry and pending-delete data into backorder advice.
- Reads the seller's reply, parses their price and decides to accept, counter, walk away or
  ask for a number. It drafts the reply, polished by Claude when enabled. A guardrail rejects
  any draft containing a figure above the decided offer.

### P5. Handles are scattered and inconsistent
- Platforms have different rules. X caps usernames at 15 characters; Instagram allows 30 and
  dots; Bluesky can use your domain as a DNS-verified handle.
- Instagram's own guidance for an inactive taken handle is to pick a variant. Trademark
  holders can file claims, but release is not guaranteed.
- Buying handles violates platform terms.

**Gap.** Founders check platforms one by one, end up with different handles everywhere, and no
tool can create the accounts for them.

**Bolo:**
- A **unified-handle finder** picks the single handle that is free on the most platforms. It
  penalises distance from the exact name, so `@name` on 9/10 beats `@namehq` on 10/10.
- **Live checks** run only where public APIs exist (GitHub, npm, PyPI, crates.io, Bluesky,
  Reddit). Elsewhere Bolo shows an estimate and a one-click verify link.
- A guided **claim run** copies the handle, email and bio, opens each sign-up page and tracks
  progress. Bolo is honest that no platform permits automated sign-up.

### P6. "Domain available" ≠ "name usable"
Several guides warn that domain availability says nothing about trademark clearance.
There is no free official keyword-search API for USPTO marks. The TSDR API is status lookup
only and needs a key.

**Bolo** runs a local **knockout screen**: famous marks (dilution), look- and sound-alikes via
edit distance and phonetic keys, descriptiveness, and common words. It maps the product to
likely Nice classes and links USPTO, WIPO Global Brand Database, EUIPO, UK IPO, OpenCorporates
and exact-match Google, each pre-filled with the name. It is clearly labelled as not legal
advice.

### P7. Linguistic and "radio test" failures
**Bolo** scores every name on six dimensions:
- pronounceability
- radio test (can you spell it after hearing it once?)
- memorability
- distinctiveness
- length
- relevance to the brief

It also screens unintended meanings in major languages and adds a text-to-speech "Hear it" and
"Radio test" button.

### P8. Fragmentation: 10+ tools and tabs
A founder today switches between a name generator, a registrar, a marketplace, social sites,
USPTO, a logo maker and a DNS guide.

**Bolo** puts it in one workspace:
- names and domains
- registrar comparison and a **cart that spans registrars**
- negotiation and handles
- trademark screen
- a **brand kit**: generated monogram marks and lockups, WCAG-checked palettes, design-token
  CSS, avatar and favicon PNGs, taglines and platform-length bios
- a **launch checklist**: SPF/DKIM/DMARC records, Bluesky domain handle, Search Console,
  entity-name check, intent-to-use trademark filing, EIN, app-store name reservation

## 3. In-platform purchase: what is actually possible

| Registrar | Programmatic registration | Constraint (primary source) |
|---|---|---|
| Porkbun | ✅ `POST /api/json/v3/domain/create/{domain}` | API keys; `cost` must match the current price; `dryRun` supported |
| Namecheap | ✅ `namecheap.domains.create` | Eligibility (≥20 domains, ≥$50 balance or ≥$50 spent in 2 yrs) + whitelisted IPv4; sandbox available |
| GoDaddy | ⚠️ restricted | Since 2024, Availability and Domains API access is limited by account size or spend (help-page versions conflict) |
| Cloudflare, Spaceship, Dynadot, Squarespace | handoff | Bolo opens their checkout with the domain pre-filled |

Bolo buys in-app through Porkbun and Namecheap when credentials are configured. Purchases are
**dry-run by default** until `BOLO_LIVE_PURCHASE=true`. Every other registrar is a pre-filled
handoff. The cart groups items by registrar and shows both "due today" and the 5-year total.

## 4. Known limits (stated plainly)
- Registrar prices other than Porkbun's are a dated snapshot (`PRICE_SNAPSHOT_DATE`). Verify at
  checkout.
- X, Instagram, TikTok, LinkedIn and Facebook have no public username lookup, so Bolo estimates
  and links to verify.
- The trademark screen is a knockout pass, not a clearance search.
- Valuations are heuristic ranges for anchoring a negotiation, not appraisals.

## Sources
- Verisign Domain Name Industry Brief, Q1–Q3 2026 — investor.verisign.com; blog.verisign.com/domain-names/q1-2026-domain-name-industry-brief-quarterly-report/
- Dynadot Quarterly Intelligence Report Q2 2026 — dynadot.com/resources/quarterly-intelligence-report-q2-2026
- Sedo / SIDN Global Domain Report 2026 — sidn.nl/en/news-and-blogs/global-domain-report-2026-stable-growth-in-the-domain-name-market
- Porkbun domain cost calculator (vendor) — porkbun.com/about/domain-cost-calculator
- Independent registrar comparisons (2026) — dev.to/devtoolpicks/namecheap-vs-porkbun-vs-cloudflare-registrar-vs-godaddy-for-indie-hackers-in-2026-35cd; allaboutcookies.org/cheap-domain-registration; namesilo.com/blog/en/domain-name-search/cheapest-com-domain-registrars-2026-comparing-real-long-term-costs
- Porkbun API v3 docs — porkbun.com/api/json/v3/documentation; porkbun.com/llms/pricing; porkbun.com/llms/domain
- Namecheap API FAQ and docs — namecheap.com/support/knowledgebase/article.aspx/9739/63/api-faq/; namecheap.com/support/api/methods/domains/create/
- GoDaddy API access changes — domainnamewire.com/2024/06/03/developers-frustrated-by-recent-godaddy-api-restrictions/; godaddy.com/help/how-do-i-access-domain-related-apis-42424
- RDAP semantics — datatracker.ietf.org/doc/rfc7480; about.rdap.org; dev.to/glitchbound/whois-is-gone-rdap-replaced-it-and-a-404-does-not-mean-what-you-think-3alh
- USPTO TSDR / Open Data Portal — catalog.data.gov/dataset/trademark-status-and-document-retrieval-tsdr-api-beta; uspto.gov trademark bulk data
- Instagram username help — help.instagram.com/513717858639392
- Founder naming practice — paulgraham.com/name.html; review.firstround.com/how-to-pick-company-name; kapwing.com/blog/what-they-dont-tell-you-about-naming-a-startup; spaceship.com/en-GB/blog/saas-product-name-guide/
