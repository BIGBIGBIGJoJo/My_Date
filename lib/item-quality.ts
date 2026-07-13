import { isValidIsoDate } from "./date";
import { rawDateItemSchema } from "./schemas";
import type { FieldProvenance, ItemQuality, RawDateItem } from "./types";

const provenanceFields: Array<keyof ItemQuality["fieldConfidence"]> = [
  "date",
  "area",
  "priceBand",
  "indoorOutdoor",
  "detailsUrl"
];

export function buildItemQuality(item: RawDateItem): ItemQuality {
  const supplied = item.quality;
  const fieldConfidence = {
    date: supplied?.fieldConfidence?.date ?? (item.startDate ? "inferred" : "unknown"),
    area: supplied?.fieldConfidence?.area ?? (item.area === "Hong Kong" ? "unknown" : "inferred"),
    priceBand: supplied?.fieldConfidence?.priceBand ?? (item.priceBand === "unknown" ? "unknown" : "inferred"),
    indoorOutdoor:
      supplied?.fieldConfidence?.indoorOutdoor ?? (item.indoorOutdoor === "unknown" ? "unknown" : "inferred"),
    detailsUrl: supplied?.fieldConfidence?.detailsUrl ?? (item.detailsUrl ? "source" : "unknown")
  } satisfies ItemQuality["fieldConfidence"];

  const warnings = new Set(supplied?.warnings ?? []);
  if (item.type === "activity" && !item.startDate) {
    warnings.add("Activity has no parsed start date.");
  }
  provenanceFields.forEach((field) => {
    if (fieldConfidence[field] === "unknown") {
      warnings.add(`${field} is unknown.`);
    }
  });

  const requiredScore = [item.title, item.summary, item.sourceUrl, item.dateLabel].filter(Boolean).length * 20;
  const optionalScore = [item.startDate, item.area !== "Hong Kong" ? item.area : undefined, item.detailsUrl, item.priceBand !== "unknown" ? item.priceBand : undefined]
    .filter(Boolean).length * 5;

  return {
    completeness: clamp(supplied?.completeness ?? requiredScore + optionalScore),
    fieldConfidence,
    warnings: [...warnings]
  };
}

export function validateRawDateItem(item: RawDateItem): { success: true; item: RawDateItem } | { success: false; issues: string[] } {
  const parsed = rawDateItemSchema.safeParse(item);
  if (!parsed.success) {
    return { success: false, issues: parsed.error.issues.map((issue) => issue.message) };
  }

  if (item.startDate && !isValidIsoDate(item.startDate)) {
    return { success: false, issues: ["startDate is not a valid calendar date"] };
  }
  if (item.endDate && !isValidIsoDate(item.endDate)) {
    return { success: false, issues: ["endDate is not a valid calendar date"] };
  }
  if (item.startDate && item.endDate && item.startDate > item.endDate) {
    return { success: false, issues: ["endDate must not precede startDate"] };
  }
  if (item.type === "activity" && !item.startDate) {
    return { success: false, issues: ["activity requires a parsed startDate"] };
  }

  return { success: true, item };
}

export function provenanceScore(value: FieldProvenance): number {
  if (value === "source") return 100;
  if (value === "inferred") return 60;
  return 35;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}
