import type { DateItem, FieldProvenance, ItemQuality } from "./types";

export function dedupeItems(items: DateItem[]): DateItem[] {
  const byKey = new Map<string, DateItem>();

  items.forEach((item) => {
    const key = identityKey(item);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      return;
    }
    byKey.set(key, mergeItems(existing, item));
  });

  return [...byKey.values()];
}

function mergeItems(left: DateItem, right: DateItem): DateItem {
  const preferred = richerItem(left, right);
  const secondary = preferred === left ? right : left;
  const quality = mergeQuality(left.quality, right.quality);

  return {
    ...preferred,
    summary: preferred.summary.length >= secondary.summary.length ? preferred.summary : secondary.summary,
    location: chooseField(left.location, right.location, left.quality.fieldConfidence.area, right.quality.fieldConfidence.area),
    priceBand: chooseField(left.priceBand, right.priceBand, left.quality.fieldConfidence.priceBand, right.quality.fieldConfidence.priceBand) ?? left.priceBand,
    indoorOutdoor:
      chooseField(
      left.indoorOutdoor,
      right.indoorOutdoor,
      left.quality.fieldConfidence.indoorOutdoor,
      right.quality.fieldConfidence.indoorOutdoor
      ) ?? left.indoorOutdoor,
    sourceTags: mergeSourceTags(left.sourceTags, right.sourceTags),
    detailsUrl: chooseField(left.detailsUrl, right.detailsUrl, left.quality.fieldConfidence.detailsUrl, right.quality.fieldConfidence.detailsUrl),
    quality,
    sourceUrl: preferred.sourceUrl
  };
}

function richerItem(left: DateItem, right: DateItem): DateItem {
  const leftScore = left.quality.completeness + explicitFieldCount(left.quality);
  const rightScore = right.quality.completeness + explicitFieldCount(right.quality);
  return rightScore > leftScore ? right : left;
}

function mergeQuality(left: ItemQuality, right: ItemQuality): ItemQuality {
  return {
    completeness: Math.max(left.completeness, right.completeness),
    fieldConfidence: {
      date: stronger(left.fieldConfidence.date, right.fieldConfidence.date),
      area: stronger(left.fieldConfidence.area, right.fieldConfidence.area),
      priceBand: stronger(left.fieldConfidence.priceBand, right.fieldConfidence.priceBand),
      indoorOutdoor: stronger(left.fieldConfidence.indoorOutdoor, right.fieldConfidence.indoorOutdoor),
      detailsUrl: stronger(left.fieldConfidence.detailsUrl, right.fieldConfidence.detailsUrl)
    },
    warnings: [...new Set([...left.warnings, ...right.warnings])]
  };
}

function chooseField<T>(left: T | undefined, right: T | undefined, leftConfidence: FieldProvenance, rightConfidence: FieldProvenance): T | undefined {
  if (stronger(rightConfidence, leftConfidence) === rightConfidence && right !== undefined) return right;
  return left ?? right;
}

function explicitFieldCount(quality: ItemQuality): number {
  return Object.values(quality.fieldConfidence).filter((value) => value === "source").length;
}

function stronger(left: FieldProvenance, right: FieldProvenance): FieldProvenance {
  const rank: Record<FieldProvenance, number> = { unknown: 0, inferred: 1, source: 2 };
  return rank[left] >= rank[right] ? left : right;
}

function identityKey(item: DateItem): string {
  return [item.type, normalizeIdentity(item.title), normalizeIdentity(item.area), item.startDate ?? "", item.endDate ?? "", normalizeIdentity(item.location ?? "")].join("|");
}

function normalizeIdentity(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function mergeSourceTags<T extends { label: string; url: string }>(left: T[], right: T[]): T[] {
  const map = new Map<string, T>();
  [...left, ...right].forEach((tag) => map.set(`${tag.label}:${tag.url}`, tag));
  return [...map.values()];
}
