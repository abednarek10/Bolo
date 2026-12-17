// When the exact-match domain is taken, founders reach for get-/try-/-hq variants.
// Some work (getdropbox.com, tryfinch.com); most hurt. These helpers generate the
// sensible ones and rank them, plus a defensive bundle of typo domains.

export const PREFIX_VARIANTS = ["get", "try", "use", "join", "go", "meet", "hey"];
export const SUFFIX_VARIANTS = ["hq", "app", "labs", "ai", "co", "inc"];

export function variantDomains(slug: string, tld = "com"): string[] {
  const out = [
    ...PREFIX_VARIANTS.map((p) => `${p}${slug}.${tld}`),
    ...SUFFIX_VARIANTS.map((s) => `${slug}${s}.${tld}`),
  ];
  return out.filter((d) => d.split(".")[0].length <= 18);
}

/** Common typo domains to defensively register (protects email + typed traffic). */
export function typoDomains(slug: string, tld = "com"): string[] {
  const set = new Set<string>();
  // doubled letters → single, single → doubled for the last consonant
  set.add(slug.replace(/(.)\1/, "$1"));
  const m = slug.match(/([bcdfgklmnprst])(?!.*[bcdfgklmnprst])/);
  if (m && m.index !== undefined) set.add(slug.slice(0, m.index) + m[1] + slug.slice(m.index));
  // ph ↔ f, c ↔ k, y ↔ i
  set.add(slug.replace(/ph/g, "f"));
  set.add(slug.replace(/c(?=[aou])/g, "k"));
  set.add(slug.replace(/k/g, "c"));
  set.add(slug.replace(/y/g, "i"));
  set.add(slug.replace(/i(?=[^aeiou]?$)/g, "y"));
  // plural / ly-less
  set.add(slug + "s");
  set.delete(slug);
  return [...set].filter((s) => s.length >= 3).slice(0, 5).map((s) => `${s}.${tld}`);
}
