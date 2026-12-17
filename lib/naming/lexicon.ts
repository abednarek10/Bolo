// Curated word banks that power Bolo's offline naming engine.
// Kept deliberately compact: quality over quantity, all brand-safe.

/** Concept clusters: a keyword in the brief expands to evocative roots. */
export const CONCEPTS: Record<string, string[]> = {
  ai: ["mind", "neuro", "cogni", "sense", "spark", "logic", "sage", "oracle", "synth", "nova"],
  data: ["atlas", "prism", "lens", "vector", "grid", "signal", "pulse", "index", "quanta", "ledger"],
  finance: ["ledger", "mint", "vault", "coin", "fund", "yield", "capital", "stack", "sterling", "tally"],
  money: ["mint", "coin", "cash", "penny", "vault", "yield", "bank", "purse"],
  health: ["vita", "pulse", "well", "care", "heal", "thrive", "cura", "bloom", "zen", "nurse"],
  fitness: ["stride", "pulse", "flex", "core", "peak", "motion", "kinetic", "sprint"],
  food: ["fork", "bite", "crumb", "spice", "harvest", "pantry", "basil", "sesame", "olive"],
  travel: ["roam", "atlas", "compass", "voyage", "nomad", "trek", "orbit", "horizon", "wander"],
  education: ["learn", "sage", "scholar", "mentor", "quill", "lumen", "academy", "tutor", "spark"],
  security: ["shield", "guard", "fort", "aegis", "sentry", "vault", "lock", "bastion", "keystone"],
  developer: ["code", "stack", "forge", "kit", "byte", "craft", "shell", "deploy", "hub", "loop"],
  design: ["canvas", "pixel", "studio", "hue", "form", "frame", "palette", "sketch", "muse"],
  productivity: ["flow", "focus", "task", "sprint", "loop", "pilot", "beam", "relay", "cadence"],
  social: ["tribe", "circle", "chorus", "echo", "village", "kin", "hive", "plaza", "huddle"],
  commerce: ["cart", "shop", "market", "bazaar", "trade", "parcel", "stall", "merchant"],
  energy: ["volt", "flux", "solar", "ion", "grid", "charge", "amp", "ember", "kinetic"],
  climate: ["terra", "verde", "canopy", "tide", "gaia", "leaf", "moss", "fjord", "carbon"],
  legal: ["lex", "verdict", "clause", "charter", "accord", "counsel", "codex"],
  realestate: ["haven", "abode", "nest", "keystone", "acre", "dwell", "habitat", "porch"],
  music: ["chord", "tempo", "echo", "verse", "rhythm", "melody", "riff", "sonic", "vinyl"],
  video: ["reel", "frame", "lens", "scene", "studio", "clip", "cinema", "vista"],
  writing: ["quill", "ink", "page", "verse", "prose", "draft", "scribe", "folio"],
  pets: ["paw", "whisker", "fetch", "tail", "pup", "kit", "burrow"],
  kids: ["sprout", "pebble", "doodle", "giggle", "bloom", "acorn", "kite"],
  hiring: ["talent", "scout", "bridge", "match", "crew", "roster", "guild"],
  sales: ["deal", "close", "pipeline", "lead", "quota", "pitch", "rally"],
  marketing: ["buzz", "spark", "beacon", "signal", "amplify", "megaphone", "glow"],
  logistics: ["route", "cargo", "fleet", "relay", "harbor", "convoy", "dock", "parcel"],
  space: ["orbit", "nova", "astro", "comet", "lunar", "stellar", "nebula", "zenith"],
  community: ["commons", "guild", "village", "circle", "hearth", "assembly", "forum"],
  analytics: ["metric", "insight", "lens", "chart", "signal", "scope", "beacon", "gauge"],
  automation: ["relay", "pilot", "auto", "loop", "engine", "cog", "flow", "bot"],
  crypto: ["chain", "block", "token", "ledger", "node", "hash", "mint", "vault"],
  gaming: ["quest", "arcade", "pixel", "level", "loot", "raid", "guild", "spawn"],
  beauty: ["glow", "luxe", "silk", "bloom", "aura", "velvet", "petal", "rouge"],
  fashion: ["thread", "stitch", "loom", "atelier", "tailor", "silk", "drape"],
  home: ["hearth", "nest", "dwell", "haven", "porch", "loft", "abode"],
  communication: ["echo", "relay", "chorus", "signal", "parley", "voice", "chat"],
  search: ["scout", "seek", "lens", "find", "compass", "beacon", "radar"],
  speed: ["swift", "dash", "bolt", "zip", "rapid", "jet", "sprint", "blitz"],
  trust: ["true", "anchor", "bond", "keystone", "steady", "oath", "candor"],
  growth: ["sprout", "bloom", "rise", "ascend", "climb", "summit", "grove"],
};

/** Keyword aliases → concept keys. */
export const ALIASES: Record<string, string> = {
  ml: "ai", llm: "ai", agent: "ai", agents: "ai", machine: "ai", intelligence: "ai", gpt: "ai",
  fintech: "finance", payments: "finance", payment: "finance", banking: "finance", invest: "finance",
  investing: "finance", accounting: "finance", tax: "finance", budget: "finance", insurance: "finance",
  healthcare: "health", medical: "health", wellness: "health", therapy: "health", mental: "health",
  clinic: "health", doctor: "health", gym: "fitness", workout: "fitness", running: "fitness",
  recipe: "food", restaurant: "food", grocery: "food", meal: "food", cooking: "food", coffee: "food",
  trip: "travel", hotel: "travel", flights: "travel", booking: "travel", tourism: "travel",
  learning: "education", course: "education", courses: "education", school: "education", edtech: "education",
  tutoring: "education", students: "education", cyber: "security", privacy: "security", auth: "security",
  identity: "security", devtools: "developer", api: "developer", coding: "developer", software: "developer",
  saas: "productivity", workflow: "productivity", tasks: "productivity", notes: "productivity",
  calendar: "productivity", team: "productivity", ecommerce: "commerce", store: "commerce", retail: "commerce",
  marketplace: "commerce", shopping: "commerce", solar: "energy", battery: "energy", ev: "energy",
  sustainability: "climate", carbon: "climate", green: "climate", law: "legal", contracts: "legal",
  property: "realestate", housing: "realestate", rental: "realestate", mortgage: "realestate",
  audio: "music", podcast: "music", film: "video", creator: "video", creators: "video", youtube: "video",
  content: "writing", blog: "writing", newsletter: "writing", dog: "pets", cat: "pets", pet: "pets",
  children: "kids", parenting: "kids", baby: "kids", recruiting: "hiring", jobs: "hiring", hr: "hiring",
  crm: "sales", ads: "marketing", seo: "marketing", brand: "marketing", shipping: "logistics",
  delivery: "logistics", supply: "logistics", freight: "logistics", satellite: "space", aerospace: "space",
  dashboard: "analytics", metrics: "analytics", insights: "analytics", bi: "analytics", automate: "automation",
  robotics: "automation", no_code: "automation", nocode: "automation", web3: "crypto", blockchain: "crypto",
  game: "gaming", games: "gaming", esports: "gaming", skincare: "beauty", cosmetics: "beauty",
  apparel: "fashion", clothing: "fashion", furniture: "home", interior: "home", messaging: "communication",
  email: "communication", chat: "communication", voice: "communication", discovery: "search",
  fast: "speed", secure: "trust", reliable: "trust", scale: "growth", startup: "growth", startups: "growth",
  founders: "growth", domain: "search", naming: "writing", names: "writing",
};

/** Vibe → phonetic and morphological preferences. */
export const VIBE_SUFFIXES: Record<string, string[]> = {
  bold: ["ex", "on", "ax", "or", "ik", "ar"],
  playful: ["oo", "y", "ie", "ly", "io", "zy"],
  premium: ["a", "ia", "ora", "elle", "ine", "eon"],
  technical: ["ix", "io", "ly", "ops", "base", "kit"],
  warm: ["ly", "a", "ie", "nest", "home", "en"],
  minimal: ["o", "a", "e", "i"],
  futuristic: ["ix", "on", "yx", "ara", "eon", "is"],
  trustworthy: ["ly", "ward", "well", "ton", "field", "ary"],
};

export const PREFIXES = ["get", "try", "use", "join", "go", "hey", "with", "meet", "hello", "my"];
export const SUFFIXES = ["hq", "app", "labs", "ai", "io", "ly", "ify", "hub", "kit", "co"];

/** Latin / Greek / classical roots with meanings. */
export const CLASSICAL: [string, string][] = [
  ["lumen", "light"], ["vera", "truth"], ["nova", "new"], ["terra", "earth"], ["aura", "breeze, glow"],
  ["vita", "life"], ["solis", "of the sun"], ["astra", "stars"], ["nexus", "connection"], ["fides", "trust"],
  ["opus", "work"], ["kairos", "the right moment"], ["sophia", "wisdom"], ["kinesis", "movement"],
  ["logos", "reason"], ["arbor", "tree"], ["meridian", "peak, midday"], ["aequor", "calm sea"],
  ["ventus", "wind"], ["clarus", "clear"], ["praxis", "practice"], ["caelum", "sky"], ["ignis", "fire"],
  ["nimbus", "cloud"], ["fortis", "strong"], ["celer", "swift"], ["lyra", "lyre"], ["orbis", "world"],
  ["aether", "upper sky"], ["vox", "voice"], ["rhea", "flow"], ["thalia", "flourishing"],
];

/** Short, evocative English words that work as standalone metaphors. */
export const METAPHORS = [
  "harbor", "lantern", "compass", "anchor", "beacon", "summit", "orbit", "keystone", "ember", "tide",
  "atlas", "meadow", "copper", "granite", "falcon", "otter", "maple", "cobalt", "saffron", "quartz",
  "willow", "juniper", "sparrow", "kestrel", "basalt", "fern", "cedar", "lark", "harvest", "drift",
  "prism", "relay", "rally", "pilot", "canvas", "loom", "forge", "kiln", "hive", "grove",
];

/**
 * Common English dictionary words — used for valuation (dictionary .coms are expensive)
 * and for availability modeling (dictionary .coms are virtually always registered).
 */
export const DICTIONARY = new Set([
  ...METAPHORS,
  ...CLASSICAL.map(([root]) => root), // classical roots used verbatim are crowded (nexus, opus, vera…)
  ...Object.values(CONCEPTS).flat(),
  "apple", "notion", "linear", "stripe", "square", "slack", "zoom", "loom", "box", "dropbox",
  "home", "house", "cloud", "light", "spark", "flow", "path", "bridge", "river", "stone", "star",
  "sun", "moon", "fire", "water", "wind", "earth", "gold", "silver", "iron", "blue", "green", "red",
  "bright", "clear", "swift", "true", "bold", "pure", "prime", "core", "peak", "edge", "base", "hub",
  "lab", "labs", "works", "shop", "store", "pay", "cash", "bank", "fund", "trade", "market", "deal",
  "team", "crew", "club", "space", "place", "point", "line", "dot", "wave", "pulse", "beat", "note",
]);

/** Syllables for invented-name synthesis (CV / CVC shapes read well across languages). */
export const ONSETS = ["b", "br", "c", "cl", "d", "f", "fl", "g", "gr", "k", "l", "m", "n", "p", "pr", "qu", "r", "s", "st", "t", "tr", "v", "z"];
export const NUCLEI = ["a", "e", "i", "o", "u", "ai", "ea", "io", "ou"];
export const CODAS = ["", "", "", "n", "r", "l", "x", "s", "m", "nt", "rk"];

/** Unintended meanings in major markets. Conservative, substring-based screen. */
export const NEGATIVE_MEANINGS: { pattern: string; lang: string; meaning: string }[] = [
  { pattern: "mist", lang: "de", meaning: "'manure / rubbish' in German" },
  { pattern: "puta", lang: "es", meaning: "vulgar slur in Spanish/Portuguese" },
  { pattern: "caca", lang: "es", meaning: "'poop' in Spanish/French/Portuguese" },
  { pattern: "kaka", lang: "nl", meaning: "'poop' in Dutch/Scandinavian languages" },
  { pattern: "merda", lang: "it", meaning: "vulgar in Italian/Portuguese" },
  { pattern: "merde", lang: "fr", meaning: "vulgar in French" },
  { pattern: "pute", lang: "fr", meaning: "vulgar slur in French" },
  { pattern: "con", lang: "fr", meaning: "vulgar insult in French when standalone" },
  { pattern: "fart", lang: "en", meaning: "flatulence in English ('speed' in Scandinavian)" },
  { pattern: "gift", lang: "de", meaning: "'poison' in German" },
  { pattern: "pussy", lang: "en", meaning: "vulgar in English" },
  { pattern: "shit", lang: "en", meaning: "vulgar in English" },
  { pattern: "fuck", lang: "en", meaning: "vulgar in English" },
  { pattern: "cum", lang: "en", meaning: "sexual connotation in English" },
  { pattern: "anal", lang: "en", meaning: "unfortunate reading in English" },
  { pattern: "nazi", lang: "en", meaning: "extremist association" },
  { pattern: "isis", lang: "en", meaning: "terror-group association" },
  { pattern: "pene", lang: "es", meaning: "'penis' in Spanish/Italian" },
  { pattern: "culo", lang: "es", meaning: "vulgar 'butt' in Spanish/Italian" },
  { pattern: "chi", lang: "zh", meaning: "can read as 'eat' or 'idiot' (痴) depending on tone" },
  { pattern: "shi", lang: "zh", meaning: "homophone of 'death' (死) in Mandarin" },
  { pattern: "baka", lang: "ja", meaning: "'idiot' in Japanese" },
  { pattern: "bog", lang: "ru", meaning: "'god' in Slavic languages — religious connotation" },
  { pattern: "kurwa", lang: "pl", meaning: "vulgar slur in Polish" },
  { pattern: "piz", lang: "sl", meaning: "vulgar in South Slavic languages" },
  { pattern: "nigg", lang: "en", meaning: "racial slur" },
];

/** Famous marks — a name containing or equal to one is a near-certain trademark conflict. */
export const FAMOUS_MARKS = [
  "google", "apple", "amazon", "meta", "facebook", "instagram", "tiktok", "microsoft", "nike", "adidas",
  "coca", "cola", "pepsi", "disney", "netflix", "spotify", "uber", "airbnb", "tesla", "openai", "chatgpt",
  "claude", "anthropic", "stripe", "paypal", "visa", "mastercard", "samsung", "sony", "intel", "nvidia",
  "oracle", "salesforce", "slack", "zoom", "shopify", "linkedin", "twitter", "youtube", "whatsapp",
  "snapchat", "pinterest", "reddit", "github", "gitlab", "figma", "notion", "canva", "adobe", "ikea",
  "starbucks", "mcdonald", "lego", "rolex", "gucci", "prada", "chanel", "hermes", "ferrari", "porsche",
  "toyota", "honda", "bmw", "mercedes", "boeing", "walmart", "target", "costco", "verizon", "xbox",
  "playstation", "nintendo", "pokemon", "marvel", "kodak", "xerox", "yahoo", "bing", "dropbox", "twitch",
];
