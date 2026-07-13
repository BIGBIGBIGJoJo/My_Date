import { load } from "cheerio";
import { formatRangeLabel, overlapsWeek, parseActivityDateRange } from "../date";
import { absoluteUrl, cleanText, compactSummary, inferArea, inferIndoorOutdoor, inferPriceBand, inferVibes } from "../text";
import type { FetchContext, RawDateItem, SourceAdapter } from "../types";

export const LCSD_URL = "https://www.lcsd.gov.hk/en/emagazine/current.html";

export const lcsdAdapter: SourceAdapter = {
  name: "LCSD Cultural Events",
  url: LCSD_URL,
  type: "activity",
  async fetchItems(context) {
    return parseLcsd(await context.fetchHtml(LCSD_URL), context);
  }
};

export function parseLcsd(html: string, context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">): RawDateItem[] {
  const $ = load(html);
  const structured = parseLcsdCards($, context);
  if (structured.length > 0) {
    return dedupe(structured).slice(0, 24);
  }

  const text = $("body").text();
  const lines = text
    .split(/\n+/)
    .map(cleanText)
    .filter((line) => line.length > 3);
  const items: RawDateItem[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const windowText = cleanText(lines.slice(index, index + 4).join(" "));
    const parsed = parseEventWindow(windowText);
    if (!parsed) {
      continue;
    }
    const title = normalizeLcsdTitle(parsed.title);
    if (isGenericTitle(title)) {
      continue;
    }
    const { dateText } = parsed;
    const { startDate, endDate } = parseActivityDateRange(dateText);
    if (!overlapsWeek(startDate, endDate, context.weekStart, context.weekEnd)) {
      continue;
    }

    const anchor = $("a")
      .filter((_, element) => cleanText($(element).text()).includes(title.slice(0, 24)))
      .first();
    const detailsUrl = absoluteUrl(anchor.attr("href"), LCSD_URL) ?? LCSD_URL;
    const combined = `${title} ${windowText}`;

    items.push({
      type: "activity",
      title,
      summary: compactSummary(windowText.replace(title, "").replace(dateText, "")),
      dateLabel: formatRangeLabel(startDate, endDate, dateText),
      rawDateText: dateText,
      startDate,
      endDate,
      area: inferArea(combined),
      priceBand: inferPriceBand(combined, "activity"),
      indoorOutdoor: inferIndoorOutdoor(combined),
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "LCSD", url: LCSD_URL }],
      sourceUrl: LCSD_URL,
      detailsUrl,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: "inferred",
          priceBand: "inferred",
          indoorOutdoor: "inferred",
          detailsUrl: detailsUrl !== LCSD_URL ? "source" : "unknown"
        },
        warnings: ["LCSD location and setting are inferred from listing text."]
      }
    });
  }

  return dedupe(items).slice(0, 24);
}

function parseLcsdCards(
  $: ReturnType<typeof load>,
  context: Pick<FetchContext, "weekStart" | "weekEnd" | "fetchedAt">
): RawDateItem[] {
  const items: RawDateItem[] = [];

  $("td[width='330'][style*='font-weight: bold']").each((_, titleCell) => {
    const title = cleanText($(titleCell).text());
    if (isGenericTitle(title)) {
      return;
    }

    const card = $(titleCell).closest("table");
    const dateText = card
      .find("td")
      .map((__, cell) => cleanText($(cell).text()))
      .get()
      .find((value) => Boolean(parseValidLcsdDate(value)));
    if (!dateText) {
      return;
    }

    const parsed = parseValidLcsdDate(dateText);
    if (!parsed || !overlapsWeek(parsed.startDate, parsed.endDate, context.weekStart, context.weekEnd)) {
      return;
    }

    const detailsUrl = absoluteUrl(card.find("a.arrow2").attr("href"), LCSD_URL) ?? LCSD_URL;
    const combined = cleanText(`${title} ${card.text()}`);
    const inferredArea = inferArea(combined);
    const area = inferredArea === "Hong Kong" && !/\b(hong kong|kowloon|island|new territories)\b/i.test(combined)
      ? "unknown"
      : inferredArea;
    const priceBand = inferPriceBand(combined, "activity");
    const indoorOutdoor = inferIndoorOutdoor(combined);

    items.push({
      type: "activity",
      title,
      summary: compactSummary(combined.replace(title, "").replace(dateText, "")),
      dateLabel: formatRangeLabel(parsed.startDate, parsed.endDate, dateText),
      rawDateText: dateText,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      area,
      priceBand,
      indoorOutdoor,
      vibeTags: inferVibes(combined),
      sourceTags: [{ label: "LCSD", url: LCSD_URL }],
      sourceUrl: LCSD_URL,
      detailsUrl,
      fetchedAt: context.fetchedAt,
      quality: {
        fieldConfidence: {
          date: "source",
          area: area === "unknown" ? "unknown" : "inferred",
          priceBand: priceBand === "unknown" ? "unknown" : "inferred",
          indoorOutdoor: indoorOutdoor === "unknown" ? "unknown" : "inferred",
          detailsUrl: detailsUrl !== LCSD_URL ? "source" : "unknown"
        },
        warnings: [
          ...(area === "unknown" ? ["LCSD listing has no explicit area."] : []),
          "LCSD location and setting are inferred from listing text."
        ]
      }
    });
  });

  return items;
}

function parseValidLcsdDate(text: string): { startDate: string; endDate: string } | undefined {
  if (/from now|from now onwards/i.test(text)) {
    return undefined;
  }
  const parsed = parseActivityDateRange(text);
  return parsed.startDate && parsed.endDate ? { startDate: parsed.startDate, endDate: parsed.endDate } : undefined;
}

function parseEventWindow(text: string): { title: string; dateText: string } | undefined {
  const dateFirst = text.match(
    /^((?:\d{1,2}(?:-| to )\d{1,2}\s+[A-Za-z]+\s+\d{4})|(?:\d{1,2}\s+[A-Za-z]+\s+\d{4}))\s+(.+?)(?:\s+Details|\s+Ticketing|$)/i
  );
  if (dateFirst) {
    return {
      dateText: cleanText(dateFirst[1]),
      title: cleanText(dateFirst[2])
    };
  }

  const titleFirst = text.match(
    /^(.+?)\s+((?:\d{1,2}(?:-| to )\d{1,2}\s+[A-Za-z]+\s+\d{4})|(?:\d{1,2}\s+[A-Za-z]+\s+\d{4}))(?:\s+Details|\s+Ticketing|$)/i
  );
  if (titleFirst) {
    return {
      title: cleanText(titleFirst[1]),
      dateText: cleanText(titleFirst[2])
    };
  }

  return undefined;
}

function dedupe(items: RawDateItem[]): RawDateItem[] {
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

function normalizeLcsdTitle(title: string): string {
  let normalized = cleanText(title);
  for (let index = 0; index < 4; index += 1) {
    normalized = normalized
      .replace(/^(Details|Ticketing\/Enrolment Details|Ticketing\/Enrolment|Performing Arts|Museums|Exhibitions)\s+/i, "")
      .replace(/\s+(Details|Ticketing\/Enrolment Details|Ticketing\/Enrolment)$/i, "");
  }
  return collapseRepeatedTitle(cleanText(normalized));
}

function isGenericTitle(title: string): boolean {
  return (
    title.length < 8 ||
    /^(details|ticketing\/enrolment|ticketing|performing arts|museums|exhibitions|view detail)$/i.test(title)
  );
}

function collapseRepeatedTitle(title: string): string {
  const words = title.split(" ");
  for (let length = 1; length <= Math.floor(words.length / 2); length += 1) {
    const first = words.slice(0, length).join(" ");
    const second = words.slice(length, length * 2).join(" ");
    if (first && first === second && words.length === length * 2) {
      return first;
    }
  }
  return title;
}
