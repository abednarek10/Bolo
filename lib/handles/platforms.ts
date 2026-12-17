// Username rules and claim flows per platform. No major social network allows
// programmatic account creation, so Bolo checks what can be checked and turns the
// rest into a guided "claim run": handle + bio on the clipboard, signup opened,
// progress tracked.

export type CheckKind = "github" | "npm" | "pypi" | "crates" | "bluesky" | "reddit" | "status" | "none";

export interface Platform {
  id: string;
  name: string;
  group: "social" | "video" | "professional" | "developer" | "community";
  min: number;
  max: number;
  pattern: RegExp; // allowed characters
  profileUrl: (h: string) => string;
  claimUrl: string;
  check: CheckKind;
  bioLimit: number;
  tip?: string;
}

const AZ09_ = /^[a-z0-9_]+$/;
const AZ09_DOT = /^[a-z0-9_.]+$/;

export const PLATFORMS: Platform[] = [
  { id: "x", name: "X", group: "social", min: 4, max: 15, pattern: AZ09_, profileUrl: (h) => `https://x.com/${h}`, claimUrl: "https://x.com/i/flow/signup", check: "none", bioLimit: 160, tip: "15-character cap: the tightest of any platform — check it first." },
  { id: "instagram", name: "Instagram", group: "social", min: 1, max: 30, pattern: AZ09_DOT, profileUrl: (h) => `https://www.instagram.com/${h}/`, claimUrl: "https://www.instagram.com/accounts/emailsignup/", check: "none", bioLimit: 150, tip: "Creating it also reserves the same name on Threads." },
  { id: "tiktok", name: "TikTok", group: "video", min: 2, max: 24, pattern: AZ09_DOT, profileUrl: (h) => `https://www.tiktok.com/@${h}`, claimUrl: "https://www.tiktok.com/signup", check: "none", bioLimit: 80 },
  { id: "youtube", name: "YouTube", group: "video", min: 3, max: 30, pattern: /^[a-z0-9_.-]+$/, profileUrl: (h) => `https://www.youtube.com/@${h}`, claimUrl: "https://www.youtube.com/handle", check: "status", bioLimit: 1000, tip: "Create a Brand Account channel so ownership isn't tied to one person." },
  { id: "linkedin", name: "LinkedIn Page", group: "professional", min: 2, max: 100, pattern: /^[a-z0-9-]+$/, profileUrl: (h) => `https://www.linkedin.com/company/${h}`, claimUrl: "https://www.linkedin.com/company/setup/new/", check: "none", bioLimit: 2000 },
  { id: "facebook", name: "Facebook Page", group: "social", min: 5, max: 50, pattern: /^[a-z0-9.]+$/, profileUrl: (h) => `https://www.facebook.com/${h}`, claimUrl: "https://www.facebook.com/pages/create", check: "none", bioLimit: 255 },
  { id: "threads", name: "Threads", group: "social", min: 1, max: 30, pattern: AZ09_DOT, profileUrl: (h) => `https://www.threads.net/@${h}`, claimUrl: "https://www.threads.net/login", check: "none", bioLimit: 150, tip: "Uses your Instagram username." },
  { id: "bluesky", name: "Bluesky", group: "social", min: 3, max: 18, pattern: /^[a-z0-9-]+$/, profileUrl: (h) => `https://bsky.app/profile/${h}.bsky.social`, claimUrl: "https://bsky.app/", check: "bluesky", bioLimit: 256, tip: "After you buy the domain, set your handle to @yourdomain.com — verified by DNS." },
  { id: "github", name: "GitHub", group: "developer", min: 1, max: 39, pattern: /^[a-z0-9-]+$/, profileUrl: (h) => `https://github.com/${h}`, claimUrl: "https://github.com/account/organizations/new", check: "github", bioLimit: 160 },
  { id: "npm", name: "npm", group: "developer", min: 1, max: 214, pattern: /^[a-z0-9._-]+$/, profileUrl: (h) => `https://www.npmjs.com/package/${h}`, claimUrl: "https://www.npmjs.com/org/create", check: "npm", bioLimit: 0, tip: "Reserve the @org scope and the bare package name." },
  { id: "pypi", name: "PyPI", group: "developer", min: 1, max: 100, pattern: /^[a-z0-9._-]+$/, profileUrl: (h) => `https://pypi.org/project/${h}/`, claimUrl: "https://pypi.org/account/register/", check: "pypi", bioLimit: 0 },
  { id: "crates", name: "crates.io", group: "developer", min: 1, max: 64, pattern: /^[a-z0-9_-]+$/, profileUrl: (h) => `https://crates.io/crates/${h}`, claimUrl: "https://crates.io/", check: "crates", bioLimit: 0 },
  { id: "reddit", name: "Reddit", group: "community", min: 3, max: 20, pattern: AZ09_, profileUrl: (h) => `https://www.reddit.com/user/${h}`, claimUrl: "https://www.reddit.com/register/", check: "reddit", bioLimit: 200, tip: "Also create r/yourname as a community so no one else does." },
  { id: "discord", name: "Discord", group: "community", min: 2, max: 32, pattern: AZ09_DOT, profileUrl: () => "https://discord.com/", claimUrl: "https://discord.com/register", check: "none", bioLimit: 190, tip: "Vanity invite URLs need a Level 3 boosted server." },
  { id: "pinterest", name: "Pinterest", group: "social", min: 3, max: 30, pattern: AZ09_, profileUrl: (h) => `https://www.pinterest.com/${h}/`, claimUrl: "https://www.pinterest.com/business/create/", check: "none", bioLimit: 500 },
  { id: "twitch", name: "Twitch", group: "video", min: 4, max: 25, pattern: AZ09_, profileUrl: (h) => `https://www.twitch.tv/${h}`, claimUrl: "https://www.twitch.tv/signup", check: "none", bioLimit: 300 },
  { id: "producthunt", name: "Product Hunt", group: "professional", min: 1, max: 20, pattern: AZ09_, profileUrl: (h) => `https://www.producthunt.com/@${h}`, claimUrl: "https://www.producthunt.com/", check: "none", bioLimit: 160 },
  { id: "substack", name: "Substack", group: "community", min: 4, max: 63, pattern: /^[a-z0-9-]+$/, profileUrl: (h) => `https://${h}.substack.com`, claimUrl: "https://substack.com/signup", check: "status", bioLimit: 300 },
  { id: "medium", name: "Medium", group: "community", min: 1, max: 30, pattern: AZ09_DOT, profileUrl: (h) => `https://medium.com/@${h}`, claimUrl: "https://medium.com/m/signin", check: "none", bioLimit: 160 },
  { id: "telegram", name: "Telegram", group: "community", min: 5, max: 32, pattern: AZ09_, profileUrl: (h) => `https://t.me/${h}`, claimUrl: "https://telegram.org/", check: "none", bioLimit: 70 },
  { id: "snapchat", name: "Snapchat", group: "social", min: 3, max: 15, pattern: /^[a-z0-9_.-]+$/, profileUrl: (h) => `https://www.snapchat.com/add/${h}`, claimUrl: "https://accounts.snapchat.com/accounts/signup", check: "none", bioLimit: 150 },
];

export const PLATFORM_BY_ID = Object.fromEntries(PLATFORMS.map((p) => [p.id, p]));
export const DEFAULT_PLATFORMS = ["x", "instagram", "tiktok", "youtube", "linkedin", "github", "bluesky", "threads", "facebook", "reddit"];

export function validHandle(p: Platform, handle: string): boolean {
  return handle.length >= p.min && handle.length <= p.max && p.pattern.test(handle);
}
