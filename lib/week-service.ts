import { getWeekWindow } from "./date";
import { dedupeItems } from "./dedupe";
import { fetchHtml } from "./fetch-html";
import { validateRawDateItem } from "./item-quality";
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
  now?: () => Date;
};

const refreshLocks = new Map<string, Promise<CachedWeekBundle>>();

export async function getWeekData(options: WeekOptions = {}): Promise<WeekData> {
  const mode = options.mode ?? "balanced";
  const now = options.now ?? (() => new Date());
  const { weekStart, weekEnd } = getWeekWindow(options.start);
  const cacheStore = options.cacheStore ?? getWeekCacheStore();

  if (!options.forceRefresh) {
    const cached = await cacheStore.readWeek(weekStart);
    if (cached) {
      const normalized = normalizeCachedBundle(cached);
      if (cached.schemaVersion !== 2 || !cached.sourceSnapshots) {
        await cacheStore.writeWeek(normalized);
      }
      return {
        weekStart,
        weekEnd,
        mode,
        generatedAt: now().toISOString(),
        items: sortByMode(normalized.items, mode),
        statuses: normalized.statuses,
        cache: {
          hit: true,
          refreshedAt: normalized.refreshedAt,
          stale: isCacheStale(normalized.refreshedAt, now())
        }
      };
    }
  }

  const refresh = async () => {
    const bundle = await refreshWeekBundle({
      weekStart,
      weekEnd,
      adapters: options.adapters,
      cacheStore,
      now
    });
    await cacheStore.writeWeek(bundle);
    return bundle;
  };

  const bundle = await withRefreshLock(weekStart, refresh);
  return {
    weekStart,
    weekEnd,
    mode,
    generatedAt: now().toISOString(),
    items: sortByMode(bundle.items, mode),
    statuses: bundle.statuses,
    cache: {
      hit: false,
      refreshedAt: bundle.refreshedAt,
      stale: false
    }
  };
}

export async function refreshWeekBundle({
  weekStart,
  weekEnd,
  adapters = defaultAdapters,
  cacheStore = getWeekCacheStore(),
  now = () => new Date()
}: {
  weekStart: string;
  weekEnd: string;
  adapters?: SourceAdapter[];
  cacheStore?: WeekCacheStore;
  now?: () => Date;
}): Promise<CachedWeekBundle> {
  const fetchedAt = now().toISOString();
  const previousHealth = await cacheStore.readSourceHealth();
  const previousBundle = await cacheStore.readWeek(weekStart);
  const settled = await Promise.allSettled(
    adapters.map(async (adapter) => {
      const items = await adapter.fetchItems({
        weekStart,
        weekEnd,
        fetchedAt,
        fetchHtml
      });
      return { adapter, items };
    })
  );

  const statuses: SourceStatus[] = [];
  const collected: DateItem[] = [];
  const sourceSnapshots: Record<string, DateItem[]> = {};

  settled.forEach((result, index) => {
    const adapter = adapters[index];
    if (result.status === "rejected") {
      const fallback = previousSnapshot(previousBundle, adapter);
      if (fallback.length > 0 && isWithinStaleWindow(fallback, fetchedAt)) {
        collected.push(...fallback);
        sourceSnapshots[adapter.name] = fallback;
      }
      statuses.push({
        source: adapter.name,
        status: "error",
        count: 0,
        url: adapter.url,
        message: result.reason instanceof Error ? result.reason.message : "Source failed"
      });
      return;
    }

    const rejected = result.value.items.filter((item) => !validateRawDateItem(item).success).length;
    const finalized = result.value.items.flatMap((item) => {
      const validation = validateRawDateItem(item);
      return validation.success ? [finalizeItem(validation.item)] : [];
    });
    sourceSnapshots[adapter.name] = finalized;
    collected.push(...finalized);
    statuses.push({
      source: adapter.name,
      status: finalized.length > 0 ? "ok" : "empty",
      count: finalized.length,
      url: adapter.url,
      message:
        finalized.length > 0
          ? rejected > 0
            ? `${rejected} invalid listing(s) discarded.`
            : undefined
          : rejected > 0
            ? "Listings were found but did not pass validation."
            : "No matching listings found for this week from parsed public HTML."
    });
  });

  const health = updateSourceHealth(statuses, previousHealth, fetchedAt);
  await cacheStore.writeSourceHealth(health.records);

  return {
    schemaVersion: 2,
    weekStart,
    weekEnd,
    refreshedAt: fetchedAt,
    items: dedupeItems(collected).map((item) => finalizeItem(item)),
    sourceSnapshots,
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
  const items = bundle.items.map(normalizeScoredItem);
  const sourceSnapshots = Object.fromEntries(
    Object.entries(bundle.sourceSnapshots ?? {}).map(([source, snapshot]) => [source, snapshot.map(normalizeScoredItem)])
  );
  return {
    ...bundle,
    schemaVersion: 2,
    items,
    sourceSnapshots
  };
}

function previousSnapshot(bundle: CachedWeekBundle | undefined, adapter: SourceAdapter): DateItem[] {
  if (!bundle) return [];
  const direct = bundle.sourceSnapshots?.[adapter.name];
  if (direct) return direct.map(normalizeScoredItem);
  return bundle.items
    .filter((item) => item.sourceUrl === adapter.url || item.sourceTags.some((tag) => tag.url === adapter.url))
    .map(normalizeScoredItem);
}

function isWithinStaleWindow(items: DateItem[], checkedAt: string): boolean {
  const newest = Math.max(...items.map((item) => new Date(item.fetchedAt).getTime()));
  const checked = new Date(checkedAt).getTime();
  return Number.isFinite(newest) && Number.isFinite(checked) && checked - newest <= 1000 * 60 * 60 * 24 * 7;
}

function isCacheStale(refreshedAt: string, now: Date): boolean {
  const refreshed = new Date(refreshedAt).getTime();
  return !Number.isFinite(refreshed) || now.getTime() - refreshed > 1000 * 60 * 60 * 24;
}

async function withRefreshLock(weekStart: string, operation: () => Promise<CachedWeekBundle>): Promise<CachedWeekBundle> {
  const existing = refreshLocks.get(weekStart);
  if (existing) return existing;
  const refreshLock = operation();
  refreshLocks.set(weekStart, refreshLock);
  try {
    return await refreshLock;
  } finally {
    refreshLocks.delete(weekStart);
  }
}
