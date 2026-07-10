import { load } from "cheerio";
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
  const candidates = new Map<string, { title: string; href?: string; summary: string }>();

  $('a[href*="/en/hongkong/r-"], a[href*="/en/hongkong/restaurant/"]').each((_, anchor) => {
    const title = cleanText($(anchor).text()).replace(/\s+\([^)]+\)$/g, "");
    if (title.length < 3 || title.length > 80 || /openrice|sign|login|search|booking/i.test(title)) {
      return;
    }
    const href = absoluteUrl($(anchor).attr("href"), OPENRICE_URL);
    const parentText = compactSummary(cleanText($(anchor).parent().text()), 160);
    candidates.set(title.toLowerCase(), {
      title,
      href,
      summary: parentText || "Listed in OpenRice romantic dining results."
    });
  });

  return [...candidates.values()].slice(0, 20).map((candidate) => {
    const combined = `${candidate.title} ${candidate.summary}`;
    return {
      type: "restaurant",
      title: candidate.title,
      summary: candidate.summary,
      dateLabel: "Weekly romantic dining pick",
      area: inferArea(combined),
      location: inferArea(combined),
      priceBand: inferPriceBand(combined, "restaurant"),
      indoorOutdoor: inferIndoorOutdoor(combined),
      vibeTags: inferVibes(`${combined} romantic dining`),
      sourceTags: [{ label: "OpenRice", url: OPENRICE_URL }],
      sourceUrl: OPENRICE_URL,
      detailsUrl: candidate.href ?? OPENRICE_URL,
      fetchedAt: context.fetchedAt,
      whyByMode: {
        balanced: "Balanced pick: OpenRice lists it under romantic dining, so it starts with date-setting relevance.",
        premium: "Premium pick: promoted when cues suggest wine, skyline, hotel, tasting menu, or polished service.",
        budget: "Budget pick: promoted when cues suggest casual dining, shared plates, or lower price friction."
      }
    };
  });
}
