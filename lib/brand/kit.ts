// Brand kit generation — pure functions, safe to run in the browser.
import { hashString, rng } from "../naming/generator";
import type { Vibe } from "../types";

export interface Palette {
  name: string;
  primary: string;
  accent: string;
  ink: string;
  paper: string;
  muted: string;
}

const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;

/** Convert HSL to hex (for exports and contrast math). */
export function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

const VIBE_HUES: Record<Vibe, [number, number, number]> = {
  // [hue center, saturation, lightness]
  bold: [12, 85, 52],
  playful: [330, 80, 60],
  premium: [42, 55, 46],
  technical: [215, 85, 52],
  warm: [24, 75, 55],
  minimal: [220, 10, 20],
  futuristic: [265, 85, 60],
  trustworthy: [205, 70, 40],
};

export function palettes(name: string, vibes: Vibe[] = ["bold"]): Palette[] {
  const r = rng(hashString(name));
  const out: Palette[] = [];
  const schemes = ["Signature", "Complement", "Duotone", "Mono"];
  const vs = vibes.length ? vibes : (["bold"] as Vibe[]);
  for (let i = 0; i < 4; i++) {
    const [hc, s, l] = VIBE_HUES[vs[i % vs.length]];
    const h = (hc + (r() - 0.5) * 30 + 360) % 360;
    const accentH = i === 1 ? (h + 180) % 360 : i === 2 ? (h + 40) % 360 : i === 3 ? h : (h + 150 + r() * 60) % 360;
    const accentS = i === 3 ? s * 0.35 : Math.min(95, s + 5);
    const p = hslToHex(h, s, l);
    // Ensure primary is usable as a button background with white text (WCAG AA ≥ 4.5 for text)
    let L = l;
    let primary = p;
    while (contrast(primary, "#ffffff") < 4.5 && L > 20) primary = hslToHex(h, s, (L -= 3));
    out.push({
      name: schemes[i],
      primary,
      accent: hslToHex(accentH, accentS, i === 3 ? 70 : 62),
      ink: hslToHex(h, 25, 10),
      paper: hslToHex(h, 30, 98),
      muted: hslToHex(h, 12, 45),
    });
  }
  return out;
}

export const FONT_PAIRS = [
  { id: "geometric", label: "Geometric", heading: "'Space Grotesk', 'Inter', system-ui, sans-serif", weight: 700, tracking: -0.04 },
  { id: "humanist", label: "Humanist", heading: "'Inter', system-ui, sans-serif", weight: 800, tracking: -0.05 },
  { id: "editorial", label: "Editorial", heading: "'Fraunces', Georgia, serif", weight: 600, tracking: -0.02 },
  { id: "mono", label: "Technical", heading: "'JetBrains Mono', ui-monospace, monospace", weight: 700, tracking: -0.03 },
] as const;

export type MarkShape = "circle" | "squircle" | "hex" | "bars" | "spark";
export const MARK_SHAPES: MarkShape[] = ["squircle", "circle", "hex", "bars", "spark"];

/** Monogram mark as a standalone SVG string (also used for avatars/favicons). */
export function markSvg(name: string, shape: MarkShape, p: Palette, size = 512, font: string = FONT_PAIRS[0].heading): string {
  const letter = (name.match(/[A-Za-z]/)?.[0] ?? "B").toUpperCase();
  const s = size;
  let bg: string;
  switch (shape) {
    case "circle":
      bg = `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="${p.primary}"/>`;
      break;
    case "hex": {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        return `${s / 2 + (s / 2) * Math.cos(a)},${s / 2 + (s / 2) * Math.sin(a)}`;
      }).join(" ");
      bg = `<polygon points="${pts}" fill="${p.primary}"/>`;
      break;
    }
    case "bars":
      bg = `<rect width="${s}" height="${s}" rx="${s * 0.22}" fill="${p.ink}"/><rect x="${s * 0.14}" y="${s * 0.7}" width="${s * 0.72}" height="${s * 0.08}" rx="${s * 0.04}" fill="${p.accent}"/>`;
      break;
    case "spark":
      bg = `<rect width="${s}" height="${s}" rx="${s * 0.24}" fill="${p.primary}"/><circle cx="${s * 0.78}" cy="${s * 0.22}" r="${s * 0.08}" fill="${p.accent}"/>`;
      break;
    default:
      bg = `<rect width="${s}" height="${s}" rx="${s * 0.28}" fill="${p.primary}"/>`;
  }
  const textFill = shape === "bars" ? p.paper : "#ffffff";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${bg}<text x="50%" y="${shape === "bars" ? "52%" : "54%"}" dominant-baseline="middle" text-anchor="middle" font-family="${font.replace(/"/g, "'")}" font-weight="700" font-size="${s * 0.56}" fill="${textFill}">${letter}</text></svg>`;
}

/** Horizontal lockup: mark + wordmark. */
export function lockupSvg(name: string, shape: MarkShape, p: Palette, fontIdx = 0, dark = false): string {
  const f = FONT_PAIRS[fontIdx % FONT_PAIRS.length];
  const h = 120;
  const w = 140 + name.length * 58;
  const mark = markSvg(name, shape, p, 96, f.heading).replace("<svg ", `<svg x="12" y="12" `);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${dark ? p.ink : p.paper}"/>${mark}<text x="128" y="62" dominant-baseline="middle" font-family="${f.heading.replace(/"/g, "'")}" font-weight="${f.weight}" letter-spacing="${f.tracking}em" font-size="64" fill="${dark ? p.paper : p.ink}">${escapeXml(name)}</text></svg>`;
}

export function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

/** Taglines from simple, proven templates (Claude can replace these when enabled). */
export function taglines(name: string, description: string): string[] {
  const what = description.split(/[.!\n]/)[0].trim().replace(/^(we|it|this)\s+(is|are|helps?|build|makes?)\s+/i, "");
  const short = what.length > 60 ? what.slice(0, 57).replace(/\s+\S*$/, "") + "…" : what;
  const clause = short.split(/,| and | so /)[0].trim();
  const verb = what.match(/\b(?:helps?|lets?)\s+(?:\w+\s+){0,3}?(?:to\s+)?([a-z]+\s+(?:[a-z]+\s+){0,4}[a-z]+)/i)?.[1];
  const out = [`${name}. ${clause.charAt(0).toUpperCase() + clause.slice(1)}.`];
  if (verb) out.push(`${verb.charAt(0).toUpperCase() + verb.slice(1)} — in minutes, not months.`);
  out.push(`Built for what's next.`, `Less busywork. More ${name}.`, `${name} — made for people who ship.`, `Start with ${name}.`);
  return out.slice(0, 5);
}

/** Platform-sized bios. */
export function bios(name: string, description: string, url: string) {
  const one = description.split(/[.!\n]/)[0].trim();
  const base = `${name}: ${one}.`;
  const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");
  return {
    x: cut(`${base} ${url}`, 160),
    instagram: cut(`${base}\n↓ ${url}`, 150),
    tiktok: cut(base, 80),
    linkedin: cut(`${base} Learn more at ${url}.`, 2000),
    youtube: cut(`${base}\n\nWebsite: ${url}`, 1000),
    github: cut(base, 160),
  };
}

/** DNS records to make the new domain a working, deliverable email domain. */
export function emailDns(domain: string) {
  return [
    { type: "MX", host: "@", value: "Set by your mail provider (Google Workspace, Fastmail, Zoho, Proton, or Cloudflare Email Routing for free forwarding)", why: "Receive mail at you@" + domain },
    { type: "TXT", host: "@", value: "v=spf1 include:_spf.google.com ~all", why: "SPF — authorise your sender (example shown for Google Workspace)" },
    { type: "TXT", host: "google._domainkey", value: "Generated in your mail provider's admin console", why: "DKIM — cryptographically sign outgoing mail" },
    { type: "TXT", host: "_dmarc", value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; adkim=s; aspf=s`, why: "DMARC — required by Gmail/Yahoo bulk-sender rules; stops spoofing" },
    { type: "TXT", host: "_atproto", value: "did=did:plc:… (from Bluesky → Settings → Handle → I have my own domain)", why: `Use @${domain} as your verified Bluesky handle` },
    { type: "CAA", host: "@", value: '0 issue "letsencrypt.org"', why: "Only your chosen CA may issue certificates" },
  ];
}

export interface ChecklistItem {
  id: string;
  group: "Protect" | "Set up" | "Legal" | "Launch";
  title: string;
  detail: string;
  url?: string;
}

export function launchChecklist(name: string, domain: string): ChecklistItem[] {
  const q = encodeURIComponent(name);
  return [
    { id: "domain", group: "Protect", title: `Register ${domain}`, detail: "Pick the registrar with the lowest 5-year cost, not the lowest first-year promo. Turn on auto-renew and registrar lock." },
    { id: "defensive", group: "Protect", title: "Grab defensive domains", detail: "Common typos and the .co/.io/.ai variants you'd hate to see a competitor own. Forward them all to the main domain." },
    { id: "handles", group: "Protect", title: "Claim social handles", detail: "Run the claim run. Use one owner email (e.g. social@" + domain + ") and a password manager shared vault." },
    { id: "lock", group: "Protect", title: "Enable 2FA + registrar lock", detail: "Domain hijacks almost always start with a compromised registrar login. Use a hardware key if you can." },
    { id: "email", group: "Set up", title: "Set up email + SPF/DKIM/DMARC", detail: "Deliverability from day one; DMARC is now required by Gmail and Yahoo for bulk senders." },
    { id: "bsky", group: "Set up", title: `Verify @${domain} on Bluesky`, detail: "Your domain becomes your verified handle — the cheapest verification badge on the internet." },
    { id: "gsc", group: "Set up", title: "Google Search Console + Bing Webmaster", detail: "Verify ownership by DNS so you see brand-search impressions from launch.", url: "https://search.google.com/search-console" },
    { id: "gbp", group: "Set up", title: "Google Business Profile / Apple Business Connect", detail: "Own your brand panel and Maps listing, even for online-only companies.", url: "https://business.google.com/" },
    { id: "tm", group: "Legal", title: "Run a full trademark clearance", detail: "Bolo's knockout screen is a first pass. Before spending on brand, get a clearance search in your classes.", url: `https://tmsearch.uspto.gov/search/search-results?query=${q}` },
    { id: "file", group: "Legal", title: "File the trademark (intent-to-use)", detail: "A US §1(b) intent-to-use filing locks your priority date before launch. Consider Madrid Protocol for international.", url: "https://www.uspto.gov/trademarks/apply" },
    { id: "entity", group: "Legal", title: "Check entity-name availability", detail: "Search your state's business registry (Delaware for most venture-backed startups) and reserve the name.", url: "https://icis.corp.delaware.gov/ecorp/entitysearch/namesearch.aspx" },
    { id: "ein", group: "Legal", title: "Get an EIN", detail: "Free from the IRS — needed for a bank account and payment processors.", url: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online" },
    { id: "appstore", group: "Launch", title: "Reserve app-store names", detail: "Creating an app record in App Store Connect reserves the name; do the same in Google Play Console.", url: "https://appstoreconnect.apple.com/" },
    { id: "ph", group: "Launch", title: "Create a Product Hunt coming-soon page", detail: "Collect followers before launch day.", url: "https://www.producthunt.com/" },
    { id: "crunchbase", group: "Launch", title: "Claim Crunchbase + LinkedIn company page", detail: "Investors and candidates check both on day one.", url: "https://www.crunchbase.com/" },
  ];
}
