import { load } from "cheerio";
import { formatRangeLabel, overlapsWeek, parseActivityDateRange } from "../date";
import { absoluteUrl, cleanText, compactSummary, inferArea, inferIndoorOutdoor, inferPriceBand, inferVibes } from "../text";
import type { FetchContext, RawDateItem, SourceAdapter } from "../types";

export const BRANDHK_URL = "https://www.brandhk.gov.hk/en/mega-event/what%27s-on-in-hong-kong";

export const brandHkAdapter: SourceAdapter = {
  name: "BrandHK What’s On",
  url: BRANDHK_URL,
  type: "activity",
  async fetchItems(context) {
    return parseBrandHk(await context.fetchHtml(BRANDHK_URL), context);
  }
};

export function parseBrandHk(html: string, context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">): RawDateItem[] {
  const $ = load(html);
  const items: RawDateItem[] = [];

  $("h2").each((_, heading) => {
    const title = cleanText($(heading).text());
    if (!title || title.length < 4 || /choose an event/i.test(title)) {
      return;
    }

    const detailsUrl = absoluteUrl($(heading).find("a").attr("href"), BRANDHK_URL) ?? BRANDHK_URL;
    const blockParts: string[] = [];
    $(heading)
      .nextUntil("h2")
      .each((__, sibling) => {
        const text = cleanText($(sibling).text());
        if (text) {
          blockParts.push(text);
        }
      });

    const block = cleanText(blockParts.join(" "));
    const dateText = block.match(/Event date:\s*([^A-Za-z]*\d{4}(?:\s*-\s*[^A-Za-z]*\d{4})?)/i)?.[1];
    if (!dateText) {
      return;
    }

    const { startDate, endDate } = parseActivityDateRange(dateText);
    if (!overlapsWeek(startDate, endDate, context.weekStart, context.weekEnd)) {
      return;
    }

    const location = block.match(/Location:\s*(.*?)\s*Event date:/i)?.[1];
    const summarySource = block.replace(/Location:.*?Event date:\s*[^.]+/i, "").replace(/^[^\p{L}\p{N}]+/u, "");
    const combined = `${title} ${block}`;

    items.push({
      type: "activity",
      title,
      summary: compactSummary(summarySource || block || title),
      dateLabel: formatRangeLabel(startDate, endDate, dateText),
      rawDateText: cleanText(dateText),
      startDate,
      endDate,
      area: inferArea(`${location ?? ""} ${title}`),
      location: location ? cleanText(location) : undefined,
      priceBand: inferPriceBand(combined, "activity"),
      indoorOutdoor: inferIndoorOutdoor(combined),
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "BrandHK", url: BRANDHK_URL }],
      sourceUrl: BRANDHK_URL,
      detailsUrl,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: location ? "source" : "unknown",
          priceBand: "inferred",
          indoorOutdoor: "inferred",
          detailsUrl: detailsUrl !== BRANDHK_URL ? "source" : "unknown"
        },
        warnings: location ? [] : ["BrandHK listing has no explicit location."]
      }
    });
  });

  return items;
}
