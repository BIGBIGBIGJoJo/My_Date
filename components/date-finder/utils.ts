import type { DateItem, IndoorOutdoor, PriceBand } from "../../lib/types";
import type { Language } from "./i18n";
import { ui } from "./i18n";

export function buildFilterOptions(items: DateItem[]) {
  return {
    areas: sortedUnique(items.map((item) => item.area)),
    priceBands: sortedUnique(items.map((item) => item.priceBand)).sort(priceSort),
    vibes: sortedUnique(items.flatMap((item) => item.vibeTags)),
    indoorOutdoor: sortedUnique(items.map((item) => item.indoorOutdoor)),
    sources: sortedUnique(items.flatMap((item) => item.sourceTags.map((tag) => tag.label)))
  };
}

export function sortedUnique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

export function priceSort(a: string, b: string): number {
  const order: PriceBand[] = ["free", "$", "$$", "$$$", "$$$$", "unknown"];
  return order.indexOf(a as PriceBand) - order.indexOf(b as PriceBand);
}

export function itemOverlapsDay(item: DateItem, day: string): boolean {
  if (!item.startDate && !item.endDate) {
    return true;
  }
  const start = item.startDate ?? item.endDate;
  const end = item.endDate ?? item.startDate;
  if (!start || !end) {
    return true;
  }
  return start <= day && end >= day;
}

export function settingLabel(value: IndoorOutdoor | string, language: Language = "en"): string {
  const text = ui[language];
  if (value === "indoor") return text.indoor;
  if (value === "outdoor") return text.outdoor;
  if (value === "both") return text.both;
  return text.settingUnknown;
}

export function formatDayLabel(iso: string, language: Language = "en"): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat(language === "zh" ? "zh-Hant-HK" : "en-HK", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(date);
}

export function formatRangeLabel(start: string, end: string, language: Language = "en"): string {
  return `${formatDayLabel(start, language)} - ${formatDayLabel(end, language)}`;
}

export function formatDateTime(iso: string, language: Language = "en"): string {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-Hant-HK" : "en-HK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong"
  }).format(new Date(iso));
}
