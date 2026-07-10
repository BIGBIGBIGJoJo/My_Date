import type { DateItem, ItemType, Mode, RawDateItem, ScoreBreakdown } from "./types";
import { slugify } from "./text";

const modes: Mode[] = ["balanced", "premium", "budget"];
const FIRST_SCREEN_SIZE = 9;

export function finalizeItem(item: RawDateItem): DateItem {
  const sourceKey = item.sourceTags.map((tag) => tag.label).join("-");
  const id = item.id ?? slugify(`${item.type}-${item.title}-${item.startDate ?? ""}-${item.area}-${sourceKey}`);
  const scoring = scoreItem(item);
  return {
    ...item,
    id,
    scores: scoring.scores,
    scoreBreakdown: scoring.breakdown,
    whyByMode: {
      balanced:
        item.whyByMode?.balanced ??
        "Balanced pick: combines date atmosphere, manageable logistics, and reasonable spend.",
      premium:
        item.whyByMode?.premium ??
        "Premium pick: stronger when the setting feels polished, scenic, or special-occasion ready.",
      budget:
        item.whyByMode?.budget ??
        "Budget pick: stronger when the experience is easy to access and does not depend on a big spend."
    }
  };
}

export function sortByMode(items: DateItem[], mode: Mode): DateItem[] {
  return diversifyTopResults([...items].sort((a, b) => compareByMode(a, b, mode)), mode);
}

function compareByMode(a: DateItem, b: DateItem, mode: Mode): number {
  const diff = b.scores[mode] - a.scores[mode];
  if (diff !== 0) {
    return diff;
  }

  const modeFitDiff = b.scoreBreakdown.modeFit[mode] - a.scoreBreakdown.modeFit[mode];
  if (modeFitDiff !== 0) {
    return modeFitDiff;
  }

  const confidenceDiff = b.scoreBreakdown.sourceConfidence - a.scoreBreakdown.sourceConfidence;
  if (confidenceDiff !== 0) {
    return confidenceDiff;
  }

  const freshnessDiff = b.scoreBreakdown.freshness - a.scoreBreakdown.freshness;
  if (freshnessDiff !== 0) {
    return freshnessDiff;
  }

  const sourceDiff = b.sourceTags.length - a.sourceTags.length;
  if (sourceDiff !== 0) {
    return sourceDiff;
  }

  return a.title.localeCompare(b.title);
}

function scoreItem(item: RawDateItem): { scores: Record<Mode, number>; breakdown: ScoreBreakdown } {
  const text = `${item.title} ${item.summary} ${item.area} ${item.location ?? ""} ${item.vibeTags.join(" ")}`
    .toLowerCase()
    .replace(/\s+/g, " ");

  const price = item.priceBand;
  const has = (pattern: RegExp) => pattern.test(text);

  let romanceFit = 46;
  let logistics = 50;
  let budgetFit = 46;

  if (item.type === "activity") {
    logistics += 4;
    budgetFit += 4;
  } else {
    romanceFit += 4;
  }

  if (has(/harbour|skyline|promenade|waterfront|view|tai kwun|museum|gallery|festival|jazz|theatre|garden/)) {
    romanceFit += 14;
  }
  if (has(/michelin|tasting|hotel|fine|french|wine|landmark|four seasons|mandarin|rosewood|steak|omakase|harbour|skyline/)) {
    romanceFit += 14;
  }
  if (has(/free|park|market|festival|street|museum|gallery|dim sum|casual|local|public|promenade/)) {
    budgetFit += 16;
  }

  if (price === "free") {
    budgetFit += 24;
    logistics += 6;
  }
  if (price === "$") {
    budgetFit += 18;
    logistics += 5;
  }
  if (price === "$$") {
    budgetFit += 9;
    logistics += 7;
    romanceFit += 4;
  }
  if (price === "$$$") {
    romanceFit += 10;
    logistics += 2;
    budgetFit -= 4;
  }
  if (price === "$$$$") {
    romanceFit += 18;
    budgetFit -= 14;
  }

  if (item.indoorOutdoor === "both") {
    logistics += 8;
  }
  if (item.indoorOutdoor === "outdoor") {
    budgetFit += 3;
  }
  if (item.indoorOutdoor === "indoor") {
    logistics += 4;
    romanceFit += 2;
  }

  if (item.area !== "Hong Kong") {
    logistics += 4;
  }
  if (item.location && item.location !== item.area) {
    logistics += 3;
  }
  if (item.sourceTags.length > 1) {
    logistics += 3;
  }

  const sourceConfidence = clampScore(
    item.sourceConfidence ??
      56 +
        item.sourceTags.length * 8 +
        (item.detailsUrl && item.detailsUrl !== item.sourceUrl ? 8 : 0) +
        (item.startDate || item.type === "restaurant" ? 5 : 0)
  );
  const freshness = scoreFreshness(item.fetchedAt);

  const breakdown: ScoreBreakdown = {
    romanceFit: clampScore(romanceFit),
    logistics: clampScore(logistics),
    budgetFit: clampScore(budgetFit),
    sourceConfidence,
    freshness,
    modeFit: {
      balanced: 0,
      premium: 0,
      budget: 0
    }
  };

  breakdown.modeFit = {
    balanced: Math.round(
      breakdown.romanceFit * 0.34 +
        breakdown.logistics * 0.30 +
        breakdown.budgetFit * 0.18 +
        breakdown.sourceConfidence * 0.12 +
        breakdown.freshness * 0.06
    ),
    premium: Math.round(
      breakdown.romanceFit * 0.46 +
        breakdown.logistics * 0.18 +
        (100 - breakdown.budgetFit) * 0.16 +
        breakdown.sourceConfidence * 0.14 +
        breakdown.freshness * 0.06 +
        (item.type === "restaurant" ? 6 : 0)
    ),
    budget: Math.round(
      breakdown.budgetFit * 0.46 +
        breakdown.logistics * 0.24 +
        breakdown.romanceFit * 0.12 +
        breakdown.sourceConfidence * 0.12 +
        breakdown.freshness * 0.06 +
        (item.type === "activity" ? 4 : 0)
    )
  };

  const scores: Record<Mode, number> = {
    balanced: clampScore(breakdown.modeFit.balanced),
    premium: clampScore(breakdown.modeFit.premium),
    budget: clampScore(breakdown.modeFit.budget)
  };

  modes.forEach((mode) => {
    const provided = item.scores?.[mode];
    if (typeof provided === "number") {
      scores[mode] = clampScore(provided);
      breakdown.modeFit[mode] = scores[mode];
    }
  });

  return { scores, breakdown };
}

function diversifyTopResults(items: DateItem[], mode: Mode): DateItem[] {
  const counts = countTypes(items);
  if (counts.activity === 0 || counts.restaurant === 0 || items.length <= 3) {
    return items;
  }

  const top = items.slice(0, FIRST_SCREEN_SIZE);
  const topCounts = countTypes(top);
  if (topCounts.activity > 0 && topCounts.restaurant > 0) {
    return items;
  }

  const missingType: ItemType = topCounts.activity === 0 ? "activity" : "restaurant";
  const missingIndex = items.findIndex((item) => item.type === missingType);
  if (missingIndex === -1) {
    return items;
  }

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
  if (Number.isNaN(fetched)) {
    return 45;
  }
  const ageHours = (Date.now() - fetched) / 1000 / 60 / 60;
  if (ageHours <= 24) {
    return 100;
  }
  if (ageHours <= 72) {
    return 86;
  }
  if (ageHours <= 24 * 7) {
    return 72;
  }
  return 58;
}

export function normalizeScoredItem(item: DateItem): DateItem {
  if (item.scoreBreakdown) {
    return item;
  }
  return finalizeItem({
    ...item,
    scores: item.scores,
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
