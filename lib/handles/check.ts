import type { HandleCheck, HandleStatus } from "../types";
import { registeredProbability } from "../domains/availability";
import { PLATFORM_BY_ID, PLATFORMS, type Platform, validHandle } from "./platforms";

// Live checks only where a platform exposes a public, ToS-friendly signal
// (public APIs / registries). Everything else gets a modelled estimate + a deep link
// to verify in one click — Bolo never scrapes logged-in pages.

const UA = { "user-agent": "Bolo-HandleCheck/1.0 (+https://github.com)" };

async function status(url: string, init?: RequestInit): Promise<number | null> {
  try {
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(3500), ...init, headers: { ...UA, ...(init?.headers ?? {}) } });
    return res.status;
  } catch {
    return null;
  }
}

async function liveCheck(p: Platform, h: string): Promise<HandleStatus | null> {
  switch (p.check) {
    case "github": {
      const s = await status(`https://api.github.com/users/${h}`, { headers: { accept: "application/vnd.github+json" } });
      return s === 404 ? "available" : s === 200 ? "taken" : null;
    }
    case "npm": {
      const s = await status(`https://registry.npmjs.org/${h}`);
      return s === 404 ? "available" : s === 200 ? "taken" : null;
    }
    case "pypi": {
      const s = await status(`https://pypi.org/pypi/${h}/json`);
      return s === 404 ? "available" : s === 200 ? "taken" : null;
    }
    case "crates": {
      const s = await status(`https://crates.io/api/v1/crates/${h}`);
      return s === 404 ? "available" : s === 200 ? "taken" : null;
    }
    case "bluesky": {
      const s = await status(`https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${h}.bsky.social`);
      return s === 400 ? "likely-available" : s === 200 ? "taken" : null;
    }
    case "reddit": {
      const s = await status(`https://www.reddit.com/api/username_available.json?user=${h}`);
      if (s !== 200) return null;
      try {
        const res = await fetch(`https://www.reddit.com/api/username_available.json?user=${h}`, { headers: UA, signal: AbortSignal.timeout(3500) });
        return (await res.json()) === true ? "available" : "taken";
      } catch {
        return null;
      }
    }
    case "status": {
      const s = await status(p.profileUrl(h), { method: "HEAD" });
      return s === 404 ? "likely-available" : s === 200 ? "likely-taken" : null;
    }
    default:
      return null;
  }
}

/** Popular platforms are more saturated than registries for the same string. */
const PLATFORM_SATURATION: Record<string, number> = {
  x: 1.05, instagram: 1.1, tiktok: 0.95, youtube: 0.85, facebook: 0.8, threads: 1.0, snapchat: 0.9, pinterest: 0.7,
  linkedin: 0.55, twitch: 0.7, reddit: 0.75, telegram: 0.6, medium: 0.6, producthunt: 0.35, substack: 0.35,
  bluesky: 0.45, discord: 0.8, github: 0.75, npm: 0.5, pypi: 0.3, crates: 0.25,
};

function modelled(p: Platform, h: string): HandleStatus {
  const pr = Math.min(0.99, registeredProbability(h, "com") * (PLATFORM_SATURATION[p.id] ?? 0.6));
  return pr >= 0.5 ? "likely-taken" : "likely-available";
}

export async function checkHandle(platformId: string, handle: string): Promise<HandleCheck> {
  const p = PLATFORM_BY_ID[platformId];
  const h = handle.toLowerCase();
  const base = { platformId, platform: p.name, handle: h, profileUrl: p.profileUrl(h), claimUrl: p.claimUrl, note: p.tip };
  if (!validHandle(p, h)) {
    return { ...base, status: "invalid", source: "rules", note: `${p.name} handles must be ${p.min}–${p.max} characters (${p.pattern.source}).` };
  }
  const live = await liveCheck(p, h);
  if (live) return { ...base, status: live, source: "live" };
  return { ...base, status: modelled(p, h), source: "model" };
}

export async function checkHandles(handle: string, platformIds = PLATFORMS.map((p) => p.id)): Promise<HandleCheck[]> {
  return Promise.all(platformIds.filter((id) => PLATFORM_BY_ID[id]).map((id) => checkHandle(id, handle)));
}

/** Candidate handles a founder would accept, best first. */
export function handleVariants(slug: string): string[] {
  const v = [slug, `${slug}hq`, `get${slug}`, `${slug}app`, `try${slug}`, `${slug}_hq`, `join${slug}`, `${slug}labs`, `${slug}official`, `use${slug}`];
  return [...new Set(v)];
}

const good = (s: HandleStatus) => s === "available" || s === "likely-available";

/**
 * Unified-handle finder: the single handle that is free on the most platforms,
 * so the brand is identical everywhere (the #1 consistency complaint from founders).
 */
export async function findUnifiedHandle(slug: string, platformIds: string[]) {
  const variants = handleVariants(slug);
  const results = await Promise.all(
    variants.map(async (handle) => {
      const checks = await checkHandles(handle, platformIds);
      const free = checks.filter((c) => good(c.status)).length;
      return { handle, checks, free, coverage: checks.length ? free / checks.length : 0 };
    }),
  );
  // Prefer the shortest/cleanest variant among those with maximum coverage.
  // Each step away from the exact name costs half a platform: @name free on 9/10 beats @namehq on 10/10.
  const value = (r: (typeof results)[number]) => r.free - variants.indexOf(r.handle) * 0.5;
  results.sort((a, b) => value(b) - value(a));
  return { best: results[0], all: results };
}
