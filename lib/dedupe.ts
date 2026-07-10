import type { DateItem } from "./types";
import { slugify } from "./text";

export function dedupeItems(items: DateItem[]): DateItem[] {
  const byKey = new Map<string, DateItem>();

  items.forEach((item) => {
    const key = slugify(`${item.type}-${item.title}-${item.area}-${item.startDate ?? ""}-${item.location ?? ""}`);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      return;
    }

    byKey.set(key, {
      ...existing,
      sourceTags: mergeSourceTags(existing.sourceTags, item.sourceTags),
      detailsUrl: existing.detailsUrl ?? item.detailsUrl,
      sourceUrl: existing.sourceUrl,
      scores: {
        balanced: Math.max(existing.scores.balanced, item.scores.balanced),
        premium: Math.max(existing.scores.premium, item.scores.premium),
        budget: Math.max(existing.scores.budget, item.scores.budget)
      },
      scoreBreakdown:
        existing.scores.balanced + existing.scores.premium + existing.scores.budget >=
        item.scores.balanced + item.scores.premium + item.scores.budget
          ? existing.scoreBreakdown
          : item.scoreBreakdown
    });
  });

  return [...byKey.values()];
}

function mergeSourceTags<T extends { label: string; url: string }>(left: T[], right: T[]): T[] {
  const map = new Map<string, T>();
  [...left, ...right].forEach((tag) => map.set(`${tag.label}:${tag.url}`, tag));
  return [...map.values()];
}
