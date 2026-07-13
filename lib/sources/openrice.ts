import { load, type CheerioAPI } from "cheerio";
import { absoluteUrl, cleanText, compactSummary, inferArea, inferIndoorOutdoor, inferPriceBand, inferVibes } from "../text";
import type { FetchContext, RawDateItem, SourceAdapter } from "../types";

export const OPENRICE_URL = "https://www.openrice.com/en/hongkong/restaurants/good-for/romantic-dining";

export const openRiceAdapter: SourceAdapter = {
  name: "OpenRice Romantic Dining",
  url: OPENRICE_URL,
  type: "restaurant",
  async fetchItems(context) {
    return parseOpenRice(await context.fetchHtml(OPENRICE_URL), context);
  }
};

export function parseOpenRice(html: string, context: Pick<FetchContext, "fetchedAt">): RawDateItem[] {
  const $ = load(html);
  const structured = parseStructuredOpenRice($, context);
  if (structured.length > 0) {
    return structured.slice(0, 40);
  }
  return parseLegacyOpenRice($, context).slice(0, 20);
}

function parseStructuredOpenRice($: CheerioAPI, context: Pick<FetchContext, "fetchedAt">): RawDateItem[] {
  const items: RawDateItem[] = [];

  $(".poi-list-cell").each((_, element) => {
    const card = $(element);
    const info = card.find(".poi-list-cell-desktop-right-top-info-section").first();
    const title = cleanText(info.find(".poi-name").first().text());
    if (!isValidRestaurantTitle(title)) {
      return;
    }

    const detailsUrl =
      absoluteUrl(card.find("a.poi-list-cell-desktop-right-link-overlay").attr("href"), OPENRICE_URL) ??
      absoluteUrl(card.find('a[href*="/en/hongkong/r-"]:not([href*="/photos/"])').first().attr("href"), OPENRICE_URL);
    const address = cleanText(info.children("div").eq(1).text());
    const metadata = info.find(".poi-list-cell-line-info-link").map((__, node) => cleanText($(node).text())).get();
    const locationText = metadata[0] ?? "";
    const cuisineText = metadata[1] ?? "";
    const priceText = metadata.find((value) => /\$|price|above|below/i.test(value)) ?? "";
    const tags = card.find(".desktop-poi-tag").map((__, node) => cleanText($(node).text())).get().filter(Boolean);
    const area = explicitArea(locationText);
    const priceBand = inferPriceBand(priceText, "restaurant");
    const indoorOutdoor = inferIndoorOutdoor(`${cuisineText} ${tags.join(" ")}`);
    const summary = compactSummary(
      [address ? `At ${address}` : "", cuisineText, priceText, ...tags.slice(0, 3)].filter(Boolean).join(" · ") ||
        "Listed in OpenRice romantic dining results."
    );

    items.push({
      type: "restaurant",
      title,
      summary,
      dateLabel: "Weekly romantic dining pick",
      area,
      location: locationText || undefined,
      priceBand,
      indoorOutdoor,
      vibeTags: inferVibes(`${title} ${cuisineText} ${tags.join(" ")} romantic dining`),
      sourceTags: [{ label: "OpenRice", url: OPENRICE_URL }],
      sourceUrl: OPENRICE_URL,
      detailsUrl: detailsUrl ?? OPENRICE_URL,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "unknown",
          area: area === "unknown" ? "unknown" : "source",
          priceBand: priceBand === "unknown" ? "unknown" : "source",
          indoorOutdoor: indoorOutdoor === "unknown" ? "unknown" : "inferred",
          detailsUrl: detailsUrl ? "source" : "unknown"
        },
        warnings: [
          ...(area === "unknown" ? ["OpenRice listing has no structured area."] : []),
          ...(priceBand === "unknown" ? ["OpenRice listing has no structured price band."] : []),
          ...(indoorOutdoor === "unknown" ? ["OpenRice listing has no structured indoor/outdoor setting."] : [])
        ]
      },
      whyByMode: buildWhyByMode()
    });
  });

  return dedupeByTitle(items);
}

function parseLegacyOpenRice($: CheerioAPI, context: Pick<FetchContext, "fetchedAt">): RawDateItem[] {
  const candidates = new Map<string, { title: string; href?: string; summary: string }>();

  $('a[href*="/en/hongkong/r-"]:not([href*="/photos/"])').each((_, anchor) => {
    const title = cleanText($(anchor).text());
    if (!isValidRestaurantTitle(title)) {
      return;
    }
    const href = absoluteUrl($(anchor).attr("href"), OPENRICE_URL);
    const parentText = cleanText($(anchor).parent().text()).replace(title, "");
    candidates.set(title.toLowerCase(), {
      title,
      href,
      summary: compactSummary(parentText) || "Listed in OpenRice romantic dining results."
    });
  });

  return [...candidates.values()].map((candidate) => {
    const combined = `${candidate.title} ${candidate.summary}`;
    const area = explicitArea(combined);
    const priceBand = inferPriceBand(combined, "restaurant");
    const indoorOutdoor = inferIndoorOutdoor(combined);
    return {
      type: "restaurant",
      title: candidate.title,
      summary: candidate.summary,
      dateLabel: "Weekly romantic dining pick",
      area,
      location: area === "unknown" ? undefined : area,
      priceBand,
      indoorOutdoor,
      vibeTags: inferVibes(`${combined} romantic dining`),
      sourceTags: [{ label: "OpenRice", url: OPENRICE_URL }],
      sourceUrl: OPENRICE_URL,
      detailsUrl: candidate.href ?? OPENRICE_URL,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "unknown",
          area: area === "unknown" ? "unknown" : "inferred",
          priceBand: priceBand === "unknown" ? "unknown" : "inferred",
          indoorOutdoor: indoorOutdoor === "unknown" ? "unknown" : "inferred",
          detailsUrl: candidate.href ? "source" : "unknown"
        },
        warnings: [
          "OpenRice listing metadata was not structured; area, price, and setting are conservative fallbacks."
        ]
      },
      whyByMode: buildWhyByMode()
    } satisfies RawDateItem;
  });
}

function explicitArea(text: string): string {
  const area = inferArea(text);
  return area === "Hong Kong" && !/\bhong kong\b/i.test(text) ? "unknown" : area;
}

function isValidRestaurantTitle(title: string): boolean {
  return (
    title.length >= 3 &&
    title.length <= 120 &&
    !/^(?:[+\d.,\s]+[Kk]?|contact us|search(?: restaurants)?|sign(?: in| up)?|login|openrice|more|view all)$/i.test(title) &&
    !/^(?:[+\d.,\s]+[Kk]?)$/.test(title)
  );
}

function buildWhyByMode(): Record<"balanced" | "premium" | "budget", string> {
  return {
    balanced: "Balanced pick: OpenRice lists it under romantic dining, so it starts with date-setting relevance.",
    premium: "Premium pick: promoted when structured cuisine or menu cues suggest a polished dining experience.",
    budget: "Budget pick: promoted when structured price cues suggest lower spending friction."
  };
}

function dedupeByTitle(items: RawDateItem[]): RawDateItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.title.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
