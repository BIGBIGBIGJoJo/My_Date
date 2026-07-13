import { load } from "cheerio";
import { formatRangeLabel, overlapsWeek, parseActivityDateRange } from "../date";
import { absoluteUrl, cleanText, compactSummary, inferArea, inferIndoorOutdoor, inferPriceBand, inferVibes } from "../text";
import type { FetchContext, RawDateItem, SourceAdapter } from "../types";

export const WESTK_URL = "https://www.westkowloon.hk/en/whats-on";

export const westKAdapter: SourceAdapter = {
  name: "WestK What’s On",
  url: WESTK_URL,
  type: "activity",
  async fetchItems(context) {
    return parseWestK(await context.fetchHtml(WESTK_URL), context);
  }
};

export function parseWestK(html: string, context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">): RawDateItem[] {
  const $ = load(html);
  const items: RawDateItem[] = [];

  $("script[type='application/ld+json']").each((_, script) => {
    const json = cleanText($(script).text());
    if (!json) {
      return;
    }
    try {
      const parsed = JSON.parse(json) as unknown;
      const events = Array.isArray(parsed) ? parsed : [parsed];
      events.forEach((event) => {
        if (!isEventShape(event)) {
          return;
        }
        const startDate = event.startDate?.slice(0, 10);
        const endDate = event.endDate?.slice(0, 10) ?? startDate;
        if (!overlapsWeek(startDate, endDate, context.weekStart, context.weekEnd)) {
          return;
        }
        const combined = `${event.name} ${event.description ?? ""} ${event.location?.name ?? ""}`;
        items.push({
          type: "activity",
          title: event.name,
          summary: compactSummary(event.description ?? event.name),
          dateLabel: formatRangeLabel(startDate, endDate),
          rawDateText: [startDate, endDate].filter(Boolean).join(" - "),
          startDate,
          endDate,
          area: inferArea(combined) === "Hong Kong" ? "West Kowloon" : inferArea(combined),
          location: event.location?.name,
          priceBand: inferPriceBand(combined, "activity"),
          indoorOutdoor: inferIndoorOutdoor(combined),
          vibeTags: inferVibes(combined),
          sourceTags: [{ label: "WestK", url: WESTK_URL }],
          sourceUrl: WESTK_URL,
          detailsUrl: event.url ?? WESTK_URL,
          fetchedAt: context.fetchedAt,
          quality: {
            fieldConfidence: {
              date: "source",
              area: event.location?.name ? "source" : "inferred",
              priceBand: "inferred",
              indoorOutdoor: "inferred",
              detailsUrl: event.url ? "source" : "unknown"
            },
            warnings: event.location?.name ? [] : ["WestK event has no structured location."]
          }
        });
      });
    } catch {
      // Non-JSON script tags are ignored; the adapter status handles empty output.
    }
  });

  if (items.length > 0) {
    return items;
  }

  const bodyText = $("body").text();
  const lines = bodyText
    .split(/\n+/)
    .map(cleanText)
    .filter(Boolean);
  for (let index = 0; index < lines.length; index += 1) {
    const line = cleanText(`${lines[index]} ${lines[index + 1] ?? ""}`);
    const match = line.match(/^(.+?)\s+(\d{2}\.\d{2}\.\d{4}\s*(?:-|–)\s*\d{2}\.\d{2}\.\d{4})/);
    if (!match) {
      continue;
    }
    const title = cleanText(match[1]);
    const dateText = match[2].replace(/\./g, "/");
    const { startDate, endDate } = parseActivityDateRange(dateText);
    if (!overlapsWeek(startDate, endDate, context.weekStart, context.weekEnd)) {
      continue;
    }
    const anchor = $("a")
      .filter((_, element) => cleanText($(element).text()).includes(title.slice(0, 24)))
      .first();
    const detailsUrl = absoluteUrl(anchor.attr("href"), WESTK_URL) ?? WESTK_URL;
    items.push({
      type: "activity",
      title,
      summary: compactSummary(line.replace(title, "").replace(match[2], "")),
      dateLabel: formatRangeLabel(startDate, endDate, dateText),
      rawDateText: dateText,
      startDate,
      endDate,
      area: "West Kowloon",
      priceBand: inferPriceBand(line, "activity"),
      indoorOutdoor: inferIndoorOutdoor(line),
      vibeTags: inferVibes(line),
      sourceTags: [{ label: "WestK", url: WESTK_URL }],
      sourceUrl: WESTK_URL,
      detailsUrl,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: "source",
          priceBand: "inferred",
          indoorOutdoor: "inferred",
          detailsUrl: detailsUrl !== WESTK_URL ? "source" : "unknown"
        },
        warnings: []
      }
    });
  }

  const linkedItems = parseWestKLinkedLines($("body").text(), context);
  return linkedItems.length > 0 ? linkedItems : items;
}

function parseWestKLinkedLines(
  bodyText: string,
  context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">
): RawDateItem[] {
  const lines = bodyText
    .split(/\n+/)
    .map(cleanText)
    .filter(Boolean);
  const items: RawDateItem[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const dateText = lines[index];
    const parsed = parseActivityDateRange(dateText.replace(/[–—]/g, "-").replace(/\./g, "/"));
    if (!parsed.startDate || !parsed.endDate || !overlapsWeek(parsed.startDate, parsed.endDate, context.weekStart, context.weekEnd)) {
      continue;
    }

    const titleCandidate = findWestKTitle(lines, index - 1) ?? findWestKTitle(lines, index + 1);
    if (!titleCandidate || /^(what's on|search|login|en|zh|popular search keywords)$/i.test(titleCandidate.title)) {
      continue;
    }

    const contextLine = titleCandidate.raw === lines[index + 1] ? lines[index + 2] ?? "" : lines[index + 1] ?? "";
    const combined = `${titleCandidate.title} ${contextLine}`;
    const indoorOutdoor = inferIndoorOutdoor(combined);
    const priceBand = inferPriceBand(combined, "activity");
    items.push({
      type: "activity",
      title: titleCandidate.title,
      summary: compactSummary(contextLine || titleCandidate.title),
      dateLabel: formatRangeLabel(parsed.startDate, parsed.endDate, dateText),
      rawDateText: dateText,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      area: "West Kowloon",
      location: contextLine || undefined,
      priceBand,
      indoorOutdoor,
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "WestK", url: WESTK_URL }],
      sourceUrl: WESTK_URL,
      detailsUrl: titleCandidate.url ?? WESTK_URL,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: "source",
          priceBand: priceBand === "unknown" ? "unknown" : "inferred",
          indoorOutdoor: indoorOutdoor === "unknown" ? "unknown" : "inferred",
          detailsUrl: titleCandidate.url ? "source" : "unknown"
        },
        warnings: indoorOutdoor === "unknown" ? ["WestK event has no structured setting."] : []
      }
    });
  }

  return dedupeWestK(items);
}

function findWestKTitle(lines: string[], index: number): { title: string; url?: string; raw: string } | undefined {
  if (index < 0 || index >= lines.length) {
    return undefined;
  }
  const raw = lines[index];
  const markdown = raw.match(/^!?\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (markdown) {
    return { title: cleanText(markdown[1].replace(/^Image \d+:\s*/i, "")), url: markdown[2], raw };
  }
  if (/^[A-Za-z][^:]{3,160}$/.test(raw) && !/^(what's on|search|login|popular search keywords)$/i.test(raw)) {
    return { title: raw, raw };
  }
  return undefined;
}

function dedupeWestK(items: RawDateItem[]): RawDateItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.title.toLowerCase()}-${item.startDate}-${item.endDate}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function isEventShape(value: unknown): value is {
  "@type"?: string;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  location?: { name?: string };
} {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.name === "string" && (record["@type"] === "Event" || Boolean(record.startDate));
}
