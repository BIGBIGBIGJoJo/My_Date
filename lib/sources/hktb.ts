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
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: "inferred",
          priceBand: "inferred",
          indoorOutdoor: "inferred",
          detailsUrl: detailsUrl !== sourceUrl ? "source" : "unknown"
        },
        warnings: ["HKTB location and setting are inferred from event text."]
      }
    });
  }

  const parsedItems = dedupeByTitle(items.filter((item) => isHktbTitle(item.title)));
  return parsedItems.length > 0 ? parsedItems : parseHktbLinkedLines($("body").text(), context, sourceUrl);
}

function parseHktbLinkedLines(
  bodyText: string,
  context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">,
  sourceUrl: string
): RawDateItem[] {
  const lines = bodyText
    .split(/\n+/)
    .map(cleanText)
    .filter(Boolean);
  const items: RawDateItem[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const dateText = lines[index];
    const parsed = parseActivityDateRange(dateText);
    if (!parsed.startDate || !parsed.endDate || !overlapsWeek(parsed.startDate, parsed.endDate, context.weekStart, context.weekEnd)) {
      continue;
    }

    const titleCandidate = findLinkedTitle(lines, index - 1) ?? findLinkedTitle(lines, index + 1);
    if (!titleCandidate || !isHktbTitle(titleCandidate.title)) {
      continue;
    }

    const contextLine = lines[index + 1] && lines[index + 1] !== titleCandidate.raw ? lines[index + 1] : "";
    const combined = `${titleCandidate.title} ${contextLine}`;
    const area = explicitArea(combined);
    const priceBand = inferPriceBand(combined, "activity");
    const indoorOutdoor = inferIndoorOutdoor(combined);
    items.push({
      type: "activity",
      title: titleCandidate.title,
      summary: compactSummary(contextLine || titleCandidate.title),
      dateLabel: formatRangeLabel(parsed.startDate, parsed.endDate, dateText),
      rawDateText: dateText,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      area,
      priceBand,
      indoorOutdoor,
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "HKTB", url: sourceUrl }],
      sourceUrl,
      detailsUrl: titleCandidate.url ?? sourceUrl,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: area === "unknown" ? "unknown" : "inferred",
          priceBand: priceBand === "unknown" ? "unknown" : "inferred",
          indoorOutdoor: indoorOutdoor === "unknown" ? "unknown" : "inferred",
          detailsUrl: titleCandidate.url ? "source" : "unknown"
        },
        warnings: [
          ...(area === "unknown" ? ["HKTB listing has no explicit area."] : []),
          "HKTB location and setting are inferred from event text."
        ]
      }
    });
  }

  return dedupeByTitle(items);
}

function findLinkedTitle(lines: string[], index: number): { title: string; url?: string; raw: string } | undefined {
  if (index < 0 || index >= lines.length) {
    return undefined;
  }
  const raw = lines[index];
  const markdown = raw.match(/^!?\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (markdown) {
    return { title: cleanText(markdown[1]), url: markdown[2], raw };
  }
  if (/^[A-Za-z][^:]{3,120}$/.test(raw) && !/^(events|festivals|today|this week|this month|see more|reset)$/i.test(raw)) {
    return { title: raw, raw };
  }
  return undefined;
}

function isHktbTitle(title: string): boolean {
  return (
    title.length >= 5 &&
    !/^[-–—]/.test(title) &&
    !/^\[/.test(title) &&
    !/\]\(https?:\/\//.test(title) &&
    !/^(search|login|language|venues|popular picks|summer activities|food & drink events|art venues)/i.test(title)
  );
}

function explicitArea(text: string): string {
  const area = inferArea(text);
  return area === "Hong Kong" && !/\bhong kong\b/i.test(text) ? "unknown" : area;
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
