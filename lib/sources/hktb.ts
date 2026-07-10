import { load } from "cheerio";
import { formatRangeLabel, overlapsWeek, parseActivityDateRange } from "../date";
import { absoluteUrl, cleanText, compactSummary, inferArea, inferIndoorOutdoor, inferPriceBand, inferVibes } from "../text";
import type { FetchContext, RawDateItem, SourceAdapter } from "../types";

export const HKTB_URL = "https://www.discoverhongkong.com/eng/events.html";
const HKTB_PARTNERNET_URL = "https://partnernet.hktb.com/usa/en/destination/events_festivals/index.html";

export const hktbAdapter: SourceAdapter = {
  name: "HKTB Events & Festivals",
  url: HKTB_URL,
  type: "activity",
  async fetchItems(context) {
    const pages = await Promise.allSettled([
      context.fetchHtml(HKTB_URL),
      context.fetchHtml(HKTB_PARTNERNET_URL)
    ]);
    return pages.flatMap((result, index) =>
      result.status === "fulfilled"
        ? parseHktb(result.value, context, index === 0 ? HKTB_URL : HKTB_PARTNERNET_URL)
        : []
    );
  }
};

export function parseHktb(
  html: string,
  context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">,
  sourceUrl = HKTB_URL
): RawDateItem[] {
  const $ = load(html);
  const lines = $("body")
    .text()
    .split(/\n+/)
    .map(cleanText)
    .filter(Boolean);
  const items: RawDateItem[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const parsed = parseLine(line) ?? parseLine(`${line} ${lines[index + 1] ?? ""}`);
    if (!parsed) {
      continue;
    }

    const { dateText, title } = parsed;
    if (!title || title.length < 4 || /:\s*$/.test(title) || /copyright|privacy|terms/i.test(title)) {
      continue;
    }

    const { startDate, endDate } = parseActivityDateRange(dateText);
    if (!overlapsWeek(startDate, endDate, context.weekStart, context.weekEnd)) {
      continue;
    }

    const anchor = $("a")
      .filter((_, element) => cleanText($(element).text()).includes(title.slice(0, 24)))
      .first();
    const detailsUrl = absoluteUrl(anchor.attr("href"), sourceUrl) ?? sourceUrl;
    const combined = `${title} ${line}`;

    items.push({
      type: "activity",
      title,
      summary: compactSummary(line.replace(dateText, "").replace(title, "") || title),
      dateLabel: formatRangeLabel(startDate, endDate, dateText),
      rawDateText: dateText,
      startDate,
      endDate,
      area: inferArea(combined),
      priceBand: inferPriceBand(combined, "activity"),
      indoorOutdoor: inferIndoorOutdoor(combined),
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "HKTB", url: sourceUrl }],
      sourceUrl,
      detailsUrl,
      fetchedAt: context.fetchedAt
    });
  }

  return dedupeByTitle(items);
}

function parseLine(line: string): { dateText: string; title: string } | undefined {
  const dateFirst = line.match(
    /^((?:\d{1,2}\s+(?:to|-)\s+\d{1,2}\s+[A-Za-z]+\s+\d{4})|(?:\d{1,2}\s+[A-Za-z]+\s+\d{4})|(?:[A-Za-z]+\s*(?:-|to)\s*[A-Za-z]+\s+\d{4})|(?:\d{1,2}\s+to\s+\d{1,2}\s+[A-Za-z]+\s+\d{4}))\s+(.+)$/
  );
  if (dateFirst) {
    return { dateText: cleanText(dateFirst[1]), title: cleanText(dateFirst[2]) };
  }

  const titleFirst = line.match(
    /^(.+?)\s+((?:\d{1,2}\s+(?:to|-)\s+\d{1,2}\s+[A-Za-z]+\s+\d{4})|(?:\d{1,2}\s+[A-Za-z]+\s+\d{4})|(?:[A-Za-z]+\s*(?:-|to)\s*[A-Za-z]+\s+\d{4}))$/
  );
  if (titleFirst) {
    return { title: cleanText(titleFirst[1]), dateText: cleanText(titleFirst[2]) };
  }

  return undefined;
}

function dedupeByTitle(items: RawDateItem[]): RawDateItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.title}-${item.startDate}-${item.endDate}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
