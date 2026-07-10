import type { DateItem, IndoorOutdoor, PriceBand } from "../../lib/types";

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

export function settingLabel(value: IndoorOutdoor | string): string {
  if (value === "indoor") return "Indoor";
  if (value === "outdoor") return "Outdoor";
  if (value === "both") return "Indoor + outdoor";
  return "Setting unknown";
}

export function formatDayLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-HK", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(date);
}

export function formatRangeLabel(start: string, end: string): string {
  return `${formatDayLabel(start)} - ${formatDayLabel(end)}`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-HK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong"
  }).format(new Date(iso));
}
