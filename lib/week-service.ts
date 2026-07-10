import { getWeekWindow } from "./date";
import { dedupeItems } from "./dedupe";
import { fetchHtml } from "./fetch-html";
import { modeSchema, isoDateSchema } from "./schemas";
import { finalizeItem, normalizeScoredItem, sortByMode } from "./scoring";
import { updateSourceHealth } from "./source-health";
import { defaultAdapters } from "./sources";
import { getWeekCacheStore, type WeekCacheStore } from "./week-cache";
import type { CachedWeekBundle, DateItem, Mode, SourceAdapter, SourceStatus, WeekData } from "./types";

type WeekOptions = {
  start?: string;
  mode?: Mode;
  forceRefresh?: boolean;
  adapters?: SourceAdapter[];
  cacheStore?: WeekCacheStore;
};

export async function getWeekData(options: WeekOptions = {}): Promise<WeekData> {
  const mode = options.mode ?? "balanced";
  const { weekStart, weekEnd } = getWeekWindow(options.start);
  const cacheStore = options.cacheStore ?? getWeekCacheStore();

  if (!options.forceRefresh) {
    const cached = await cacheStore.readWeek(weekStart);
    if (cached) {
      const normalized = normalizeCachedBundle(cached);
      return {
        weekStart,
        weekEnd,
        mode,
        generatedAt: new Date().toISOString(),
        items: sortByMode(normalized.items, mode),
        statuses: normalized.statuses,
        cache: {
          hit: true,
          refreshedAt: normalized.refreshedAt
        }
      };
    }
  }

  const bundle = await refreshWeekBundle({ weekStart, weekEnd, adapters: options.adapters, cacheStore });
  await cacheStore.writeWeek(bundle);

  return {
    weekStart,
    weekEnd,
    mode,
    generatedAt: new Date().toISOString(),
    items: sortByMode(bundle.items, mode),
    statuses: bundle.statuses,
    cache: {
      hit: false,
      refreshedAt: bundle.refreshedAt
    }
  };
}

export async function refreshWeekBundle({
  weekStart,
  weekEnd,
  adapters = defaultAdapters,
  cacheStore = getWeekCacheStore()
}: {
  weekStart: string;
  weekEnd: string;
  adapters?: SourceAdapter[];
  cacheStore?: WeekCacheStore;
}): Promise<CachedWeekBundle> {
  const fetchedAt = new Date().toISOString();
  const previousHealth = await cacheStore.readSourceHealth();
  const settled = await Promise.allSettled(
    adapters.map(async (adapter) => {
      const items = await adapter.fetchItems({
        weekStart,
        weekEnd,
        fetchedAt,
        fetchHtml
      });
      return {
        adapter,
        items
      };
    })
  );

  const statuses: SourceStatus[] = [];
  const collected: DateItem[] = [];

  settled.forEach((result, index) => {
    const adapter = adapters[index];
    if (result.status === "rejected") {
      statuses.push({
        source: adapter.name,
        status: "error",
        count: 0,
        url: adapter.url,
        message: result.reason instanceof Error ? result.reason.message : "Source failed"
      });
      return;
    }

    const finalized = result.value.items.map(finalizeItem);
    collected.push(...finalized);
    statuses.push({
      source: adapter.name,
      status: finalized.length > 0 ? "ok" : "empty",
      count: finalized.length,
      url: adapter.url,
      message: finalized.length > 0 ? undefined : "No matching listings found for this week from parsed public HTML."
    });
  });

  const health = updateSourceHealth(statuses, previousHealth, fetchedAt);
  await cacheStore.writeSourceHealth(health.records);

  return {
    weekStart,
    weekEnd,
    refreshedAt: fetchedAt,
    items: dedupeItems(collected),
    statuses: health.statuses
  };
}

export function isMode(value: string | null | undefined): value is Mode {
  return modeSchema.safeParse(value).success;
}

export function isIsoDate(value: string | null | undefined): value is string {
  return isoDateSchema.safeParse(value).success;
}

function normalizeCachedBundle(bundle: CachedWeekBundle): CachedWeekBundle {
  return {
    ...bundle,
    items: bundle.items.map(normalizeScoredItem)
  };
}
