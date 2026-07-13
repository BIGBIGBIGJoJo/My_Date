import { buildItemQuality, provenanceScore } from "./item-quality";
import type { DateItem, ItemType, Mode, RawDateItem, ScoreBreakdown } from "./types";
import { slugify } from "./text";

const FIRST_SCREEN_SIZE = 9;

const ROMANCE_CUES = /harbour|skyline|promenade|waterfront|view|tai kwun|museum|gallery|festival|jazz|theatre|garden/i;
const PREMIUM_CUES = /michelin|tasting|hotel|fine|french|wine|landmark|four seasons|mandarin|rosewood|steak|omakase|harbour|skyline/i;
const BUDGET_CUES = /free|park|market|festival|street|museum|gallery|dim sum|casual|local|public|promenade/i;

export function finalizeItem(item: RawDateItem): DateItem {
  const sourceKey = item.sourceTags.map((tag) => tag.label).join("-");
  const id = item.id ?? slugify(`${item.type}-${item.title}-${item.startDate ?? ""}-${item.area}-${sourceKey}`);
  const quality = buildItemQuality(item);
  const scoring = scoreItem({ ...item, quality });

  return {
    ...item,
    id,
    quality,
    scores: scoring.scores,
    scoreBreakdown: scoring.breakdown,
    whyByMode: buildWhyByMode(item, scoring.breakdown),
    whyByModeZh: buildWhyByModeZh(item, scoring.breakdown)
  };
}

export function sortByMode(items: DateItem[], mode: Mode): DateItem[] {
  return diversifyTopResults([...items].sort((a, b) => compareByMode(a, b, mode)), mode);
}

function compareByMode(a: DateItem, b: DateItem, mode: Mode): number {
  const diff = b.scores[mode] - a.scores[mode];
  if (diff !== 0) return diff;

  const modeFitDiff = b.scoreBreakdown.modeFit[mode] - a.scoreBreakdown.modeFit[mode];
  if (modeFitDiff !== 0) return modeFitDiff;

  const qualityDiff = b.quality.completeness - a.quality.completeness;
  if (qualityDiff !== 0) return qualityDiff;

  const confidenceDiff = b.scoreBreakdown.sourceConfidence - a.scoreBreakdown.sourceConfidence;
  if (confidenceDiff !== 0) return confidenceDiff;

  const freshnessDiff = b.scoreBreakdown.freshness - a.scoreBreakdown.freshness;
  if (freshnessDiff !== 0) return freshnessDiff;

  return a.title.localeCompare(b.title);
}

function scoreItem(item: RawDateItem & { quality: DateItem["quality"] }): {
  scores: Record<Mode, number>;
  breakdown: ScoreBreakdown;
} {
  const text = `${item.title} ${item.summary} ${item.area} ${item.location ?? ""} ${item.vibeTags.join(" ")}`
    .toLowerCase()
    .replace(/\s+/g, " ");

  let romanceFit = item.type === "restaurant" ? 50 : 46;
  let logistics = item.type === "activity" ? 54 : 50;
  let budgetFit = item.type === "activity" ? 50 : 46;

  if (ROMANCE_CUES.test(text)) {
    romanceFit += 14;
  }
  if (PREMIUM_CUES.test(text)) {
    romanceFit += 12;
  }
  if (BUDGET_CUES.test(text)) {
    budgetFit += 14;
  }

  if (item.priceBand === "free") {
    budgetFit += 24;
    logistics += 6;
  } else if (item.priceBand === "$") {
    budgetFit += 18;
    logistics += 5;
  } else if (item.priceBand === "$$") {
    budgetFit += 9;
    logistics += 7;
    romanceFit += 4;
  } else if (item.priceBand === "$$$") {
    romanceFit += 10;
    logistics += 2;
    budgetFit -= 4;
  } else if (item.priceBand === "$$$$") {
    romanceFit += 18;
    budgetFit -= 14;
  }

  if (item.indoorOutdoor === "both") logistics += 8;
  if (item.indoorOutdoor === "outdoor") {
    budgetFit += 3;
  }
  if (item.indoorOutdoor === "indoor") {
    logistics += 4;
    romanceFit += 2;
  }
  if (item.area !== "Hong Kong") logistics += 4;
  if (item.location && item.location !== item.area) logistics += 3;

  const sourceConfidence = clampScore(
    item.sourceTags.length > 0
      ? Math.round(
          (provenanceScore(item.quality.fieldConfidence.date) +
            provenanceScore(item.quality.fieldConfidence.area) +
            provenanceScore(item.quality.fieldConfidence.priceBand) +
            provenanceScore(item.quality.fieldConfidence.indoorOutdoor) +
            provenanceScore(item.quality.fieldConfidence.detailsUrl)) /
            5 +
            Math.min(5, item.sourceTags.length - 1)
        )
      : 35
  );
  const freshness = scoreFreshness(item.fetchedAt);
  const completeness = item.quality.completeness;

  const breakdown: ScoreBreakdown = {
    romanceFit: clampScore(romanceFit),
    logistics: clampScore(logistics),
    budgetFit: clampScore(budgetFit),
    sourceConfidence,
    completeness,
    freshness,
    modeFit: { balanced: 0, premium: 0, budget: 0 }
  };

  breakdown.modeFit = {
    balanced: Math.round(
      breakdown.romanceFit * 0.32 +
        breakdown.logistics * 0.28 +
        breakdown.budgetFit * 0.18 +
        breakdown.sourceConfidence * 0.10 +
        breakdown.completeness * 0.08 +
        breakdown.freshness * 0.04
    ),
    premium: Math.round(
      breakdown.romanceFit * 0.43 +
        breakdown.logistics * 0.16 +
        (100 - breakdown.budgetFit) * 0.15 +
        breakdown.sourceConfidence * 0.10 +
        breakdown.completeness * 0.10 +
        breakdown.freshness * 0.06 +
        (item.type === "restaurant" ? 6 : 0)
    ),
    budget: Math.round(
      breakdown.budgetFit * 0.43 +
        breakdown.logistics * 0.22 +
        breakdown.romanceFit * 0.12 +
        breakdown.sourceConfidence * 0.09 +
        breakdown.completeness * 0.10 +
        breakdown.freshness * 0.04 +
        (item.type === "activity" ? 4 : 0)
    )
  };

  return {
    scores: {
      balanced: clampScore(breakdown.modeFit.balanced),
      premium: clampScore(breakdown.modeFit.premium),
      budget: clampScore(breakdown.modeFit.budget)
    },
    breakdown
  };
}

function buildWhyByMode(item: RawDateItem, breakdown: ScoreBreakdown): Record<Mode, string> {
  const text = `${item.title} ${item.summary} ${item.vibeTags.join(" ")}`.toLowerCase();
  const balanced = [
    breakdown.romanceFit >= 65 ? "date-setting atmosphere" : undefined,
    breakdown.logistics >= 65 ? "manageable logistics" : undefined,
    breakdown.completeness >= 80 ? "complete source details" : undefined
  ].filter(Boolean);
  const premium = [
    breakdown.romanceFit >= 70 ? "strong romantic cues" : undefined,
    item.priceBand === "$$$" || item.priceBand === "$$$$" || PREMIUM_CUES.test(text) ? "polished or special-occasion signals" : undefined,
    breakdown.sourceConfidence >= 70 ? "well-supported source details" : undefined
  ].filter(Boolean);
  const budget = [
    breakdown.budgetFit >= 65 ? "lower-cost or public-access cues" : undefined,
    item.priceBand === "free" || item.priceBand === "$" ? "clearer price value" : undefined,
    breakdown.logistics >= 65 ? "easy logistics" : undefined
  ].filter(Boolean);

  return {
    balanced: explanation("Balanced", balanced, "a balanced mix of atmosphere, logistics, and value"),
    premium: explanation("Premium", premium, "a more polished date setting"),
    budget: explanation("Budget", budget, "lower spending friction")
  };
}

function buildWhyByModeZh(item: RawDateItem, breakdown: ScoreBreakdown): Record<Mode, string> {
  const text = `${item.title} ${item.summary} ${item.vibeTags.join(" ")}`.toLowerCase();
  const balanced = [
    breakdown.romanceFit >= 65 ? "有約會氣氛" : undefined,
    breakdown.logistics >= 65 ? "交通安排較容易" : undefined,
    breakdown.completeness >= 80 ? "來源資料完整" : undefined
  ].filter(Boolean);
  const premium = [
    breakdown.romanceFit >= 70 ? "浪漫元素較強" : undefined,
    item.priceBand === "$$$" || item.priceBand === "$$$$" || PREMIUM_CUES.test(text) ? "有精緻或特別場合元素" : undefined,
    breakdown.sourceConfidence >= 70 ? "來源資料支持較充足" : undefined
  ].filter(Boolean);
  const budget = [
    breakdown.budgetFit >= 65 ? "花費較低或屬公共體驗" : undefined,
    item.priceBand === "free" || item.priceBand === "$" ? "價格價值較清晰" : undefined,
    breakdown.logistics >= 65 ? "行程安排較容易" : undefined
  ].filter(Boolean);

  return {
    balanced: chineseExplanation("平衡選擇", balanced, "在氣氛、交通及價值之間較平均"),
    premium: chineseExplanation("高質選擇", premium, "約會場景較精緻"),
    budget: chineseExplanation("輕預算選擇", budget, "花費壓力較低")
  };
}

function chineseExplanation(label: string, reasons: Array<string | undefined>, fallback: string): string {
  const unique = [...new Set(reasons.filter((reason): reason is string => Boolean(reason)))];
  return `${label}：${unique.length > 0 ? unique.join("、") : fallback}。`;
}

function explanation(label: string, reasons: Array<string | undefined>, fallback: string): string {
  const unique = [...new Set(reasons.filter((reason): reason is string => Boolean(reason)))];
  return `${label} pick: ${unique.length > 0 ? unique.join(", ") : fallback}.`;
}

function diversifyTopResults(items: DateItem[], mode: Mode): DateItem[] {
  const counts = countTypes(items);
  if (counts.activity === 0 || counts.restaurant === 0 || items.length <= 3) return items;

  const top = items.slice(0, FIRST_SCREEN_SIZE);
  const topCounts = countTypes(top);
  if (topCounts.activity > 0 && topCounts.restaurant > 0) return items;

  const missingType: ItemType = topCounts.activity === 0 ? "activity" : "restaurant";
  const missingIndex = items.findIndex((item) => item.type === missingType && item.quality.completeness >= 60);
  if (missingIndex === -1) return items;

  const promoted = items[missingIndex];
  const remaining = items.filter((_, index) => index !== missingIndex);
  const insertAt = mode === "premium" && missingType === "activity" ? 4 : 2;
  return [...remaining.slice(0, insertAt), promoted, ...remaining.slice(insertAt)];
}

function countTypes(items: DateItem[]): Record<ItemType, number> {
  return items.reduce<Record<ItemType, number>>(
    (counts, item) => {
      counts[item.type] += 1;
      return counts;
    },
    { activity: 0, restaurant: 0 }
  );
}

function scoreFreshness(fetchedAt: string): number {
  const fetched = new Date(fetchedAt).getTime();
  if (Number.isNaN(fetched)) return 45;
  const ageHours = (Date.now() - fetched) / 1000 / 60 / 60;
  if (ageHours <= 24) return 100;
  if (ageHours <= 72) return 86;
  if (ageHours <= 24 * 7) return 72;
  return 58;
}

export function normalizeScoredItem(item: DateItem): DateItem {
  return finalizeItem({
    ...item,
    quality: item.quality,
    whyByMode: item.whyByMode
  });
}

export function hasFirstScreenDiversity(items: DateItem[]): boolean {
  const top = items.slice(0, FIRST_SCREEN_SIZE);
  const counts = countTypes(top);
  return counts.activity > 0 && counts.restaurant > 0;
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}
