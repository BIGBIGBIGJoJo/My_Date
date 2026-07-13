import type { IndoorOutdoor, PriceBand } from "./types";

const hkAreas = [
  "Central",
  "Sheung Wan",
  "Sai Ying Pun",
  "Causeway Bay",
  "Wan Chai",
  "Admiralty",
  "Tsim Sha Tsui",
  "Jordan",
  "Yau Ma Tei",
  "Mong Kok",
  "West Kowloon",
  "Kai Tak",
  "Sha Tin",
  "Tsuen Wan",
  "Tai Kwun",
  "Happy Valley",
  "Kennedy Town",
  "Repulse Bay",
  "Stanley",
  "Cheung Chau",
  "Lantau",
  "Kowloon",
  "Hong Kong Island",
  "New Territories"
];

const vibeDictionary: Array<[string[], string]> = [
  [["harbour", "promenade", "waterfront", "skyline", "sea"], "harbour view"],
  [["museum", "gallery", "art", "exhibition", "culture", "heritage"], "culture"],
  [["jazz", "music", "concert", "orchestra", "theatre", "musical"], "performance"],
  [["garden", "park", "flower", "nature", "outdoor"], "outdoor stroll"],
  [["wine", "cocktail", "bar"], "drinks"],
  [["french", "tasting", "michelin", "hotel", "fine"], "premium dining"],
  [["dim sum", "cantonese", "local", "neon"], "local flavour"],
  [["festival", "carnival", "market", "dragon boat"], "festival"]
];

export function cleanText(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

export function compactSummary(text: string, maxLength = 170): string {
  const cleaned = cleanText(text);
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  const cut = cleaned.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : cut.length).trim()}...`;
}

export function slugify(input: string): string {
  return cleanText(input)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function absoluteUrl(url: string | undefined, baseUrl: string): string | undefined {
  if (!url) {
    return undefined;
  }
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return undefined;
  }
}

export function inferArea(text: string): string {
  const lowered = text.toLowerCase();
  const found = [...hkAreas]
    .sort((left, right) => right.length - left.length)
    .find((area) => new RegExp(`\\b${area.replace(/ /g, "\\s+")}\\b`, "i").test(lowered));
  return found ?? "Hong Kong";
}

export function inferIndoorOutdoor(text: string): IndoorOutdoor {
  const lowered = text.toLowerCase();
  const outdoor = /(promenade|park|harbour|waterfront|garden|outdoor|island|race|festival|market)/i.test(
    lowered
  );
  const indoor = /(museum|gallery|restaurant|hotel|mall|theatre|arena|hall|centre|center|dining|bar)/i.test(
    lowered
  );
  if (outdoor && indoor) {
    return "both";
  }
  if (outdoor) {
    return "outdoor";
  }
  if (indoor) {
    return "indoor";
  }
  return "unknown";
}

export function inferPriceBand(text: string, type: "activity" | "restaurant"): PriceBand {
  const lowered = text.toLowerCase();
  if (/(free|no admission|complimentary|\$0|hk\$0|hkd0)/i.test(lowered)) {
    return "free";
  }
  if (/(hk\$|hkd|\$)\s?(1[0-9]{2}|2[0-9]{2})\b/i.test(lowered)) {
    return "$$";
  }
  if (/(hk\$|hkd|\$)\s?([3-7][0-9]{2})\b/i.test(lowered)) {
    return "$$$";
  }
  if (/(hk\$|hkd|\$)\s?([89][0-9]{2}|[1-9][0-9]{3,})\b/i.test(lowered)) {
    return "$$$$";
  }
  if (/(michelin|tasting menu|hotel|fine[- ]dining|omakase|steakhouse|mandarin oriental|four seasons|rosewood)/i.test(lowered)) {
    return "$$$$";
  }
  if (/(wine|french|cocktail|omakase|steakhouse|landmark)/i.test(lowered)) {
    return type === "restaurant" ? "$$$" : "$$";
  }
  if (/(casual|dim sum|market|festival|street|park|museum|gallery)/i.test(lowered)) {
    return type === "restaurant" ? "$$" : "$";
  }
  return "unknown";
}

export function inferVibes(text: string): string[] {
  const lowered = text.toLowerCase();
  const vibes = vibeDictionary
    .filter(([keywords]) => keywords.some((keyword) => lowered.includes(keyword)))
    .map(([, vibe]) => vibe);
  return Array.from(new Set(vibes)).slice(0, 5);
}

export function extractLineAfter(label: string, text: string): string | undefined {
  const match = text.match(new RegExp(`${label}\\s*:?\\s*([^\\n]+)`, "i"));
  return match ? cleanText(match[1]) : undefined;
}
