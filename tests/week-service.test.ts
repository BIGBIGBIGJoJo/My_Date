import { describe, expect, it } from "vitest";
import { finalizeItem } from "../lib/scoring";
import type { WeekCacheStore } from "../lib/week-cache";
import { getWeekData, refreshWeekBundle } from "../lib/week-service";
import type { CachedWeekBundle, SourceAdapter, SourceHealthRecord } from "../lib/types";

describe("week service", () => {
  it("returns sorted cache hits through the cache abstraction", async () => {
    const cachedItem = finalizeItem({
      type: "restaurant",
      title: "Cached Harbour Dinner",
      summary: "A romantic restaurant with skyline views.",
      dateLabel: "Weekly dining pick",
      area: "Central",
      location: "Central",
      priceBand: "$$$$",
      indoorOutdoor: "indoor",
      vibeTags: ["premium dining", "harbour view"],
      sourceTags: [{ label: "Cached", url: "https://example.com/cache" }],
      sourceUrl: "https://example.com/cache",
      detailsUrl: "https://example.com/cache/details",
      fetchedAt: "2026-06-15T08:00:00.000Z"
    });
    const cacheStore = createMemoryCache({
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      refreshedAt: "2026-06-15T08:00:00.000Z",
      items: [cachedItem],
      statuses: [
        {
          source: "Cached",
          status: "ok",
          count: 1,
          url: "https://example.com/cache",
          lastCheckedAt: "2026-06-15T08:00:00.000Z",
          lastSuccessAt: "2026-06-15T08:00:00.000Z",
          consecutiveFailures: 0,
          freshness: "fresh"
        }
      ]
    });

    const data = await getWeekData({
      start: "2026-06-22",
      mode: "premium",
      cacheStore
    });

    expect(data.cache.hit).toBe(true);
    expect(data.items[0].title).toBe("Cached Harbour Dinner");
    expect(data.items[0].scoreBreakdown.romanceFit).toBeGreaterThan(0);
    expect(data.statuses[0].freshness).toBe("fresh");
  });

  it("keeps partial results when one source fails", async () => {
    const adapters: SourceAdapter[] = [
      {
        name: "Working Source",
        url: "https://example.com/ok",
        type: "activity",
        async fetchItems(context) {
          return [
            {
              type: "activity",
              title: "Harbour gallery walk",
              summary: "A public art walk near the harbour.",
              dateLabel: "Jun 27",
              startDate: "2026-06-27",
              endDate: "2026-06-27",
              area: "West Kowloon",
              priceBand: "free",
              indoorOutdoor: "both",
              vibeTags: ["culture", "harbour view"],
              sourceTags: [{ label: "Working", url: "https://example.com/ok" }],
              sourceUrl: "https://example.com/ok",
              fetchedAt: context.fetchedAt
            }
          ];
        }
      },
      {
        name: "Empty Source",
        url: "https://example.com/empty",
        type: "restaurant",
        async fetchItems() {
          return [];
        }
      },
      {
        name: "Failing Source",
        url: "https://example.com/fail",
        type: "restaurant",
        async fetchItems() {
          throw new Error("blocked");
        }
      }
    ];

    const bundle = await refreshWeekBundle({
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      adapters
    });

    expect(bundle.items).toHaveLength(1);
    expect(bundle.statuses.map((status) => status.status)).toEqual(["ok", "empty", "error"]);
    expect(bundle.items[0].scores.budget).toBeGreaterThan(bundle.items[0].scores.premium);
    expect(bundle.statuses.every((status) => status.lastCheckedAt)).toBe(true);
    expect(bundle.statuses.find((status) => status.status === "error")?.freshness).toBe("unavailable");
  });

  it("dedupes the same listing while preserving source attribution", async () => {
    const adapters: SourceAdapter[] = ["A", "B"].map((label) => ({
      name: `Source ${label}`,
      url: `https://example.com/${label}`,
      type: "activity",
      async fetchItems(context) {
        return [
          {
            type: "activity",
            title: "Dragon Boat Races",
            summary: "Harbour event.",
            dateLabel: "Jun 27 - Jun 28",
            startDate: "2026-06-27",
            endDate: "2026-06-28",
            area: "Tsim Sha Tsui",
            location: "Tsim Sha Tsui Promenade",
            priceBand: "free",
            indoorOutdoor: "outdoor",
            vibeTags: ["festival"],
            sourceTags: [{ label, url: `https://example.com/${label}` }],
            sourceUrl: `https://example.com/${label}`,
            fetchedAt: context.fetchedAt
          }
        ];
      }
    }));

    const bundle = await refreshWeekBundle({
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      adapters
    });

    expect(bundle.items).toHaveLength(1);
    expect(bundle.items[0].sourceTags.map((tag) => tag.label).sort()).toEqual(["A", "B"]);
  });

  it("persists source health between refreshes", async () => {
    const cacheStore = createMemoryCache(undefined, [
      {
        source: "Recovering Source",
        url: "https://example.com/recovering",
        status: "ok",
        lastCheckedAt: "2026-06-14T08:00:00.000Z",
        lastSuccessAt: "2026-06-14T08:00:00.000Z",
        lastCount: 3,
        consecutiveFailures: 0
      }
    ]);
    const adapters: SourceAdapter[] = [
      {
        name: "Recovering Source",
        url: "https://example.com/recovering",
        type: "activity",
        async fetchItems() {
          throw new Error("blocked");
        }
      }
    ];

    const bundle = await refreshWeekBundle({
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      adapters,
      cacheStore,
      now: () => new Date("2026-06-15T08:00:00.000Z")
    });

    expect(bundle.statuses[0]).toMatchObject({
      source: "Recovering Source",
      status: "error",
      freshness: "stale",
      consecutiveFailures: 1
    });
    expect(cacheStore.records[0]).toMatchObject({
      source: "Recovering Source",
      status: "error",
      consecutiveFailures: 1
    });
  });

  it("retains a recent source snapshot when the source fails", async () => {
    const previousItem = finalizeItem({
      type: "activity",
      title: "Cached Harbour Concert",
      summary: "A dated outdoor concert.",
      dateLabel: "Jun 27",
      startDate: "2026-06-27",
      endDate: "2026-06-27",
      area: "Central",
      priceBand: "free",
      indoorOutdoor: "outdoor",
      vibeTags: ["performance"],
      sourceTags: [{ label: "Recovering Source", url: "https://example.com/recovering" }],
      sourceUrl: "https://example.com/recovering",
      fetchedAt: "2026-06-14T08:00:00.000Z"
    });
    const cacheStore = createMemoryCache({
      schemaVersion: 2,
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      refreshedAt: "2026-06-14T08:00:00.000Z",
      items: [previousItem],
      sourceSnapshots: { "Recovering Source": [previousItem] },
      statuses: []
    }, [
      {
        source: "Recovering Source",
        url: "https://example.com/recovering",
        status: "ok",
        lastCheckedAt: "2026-06-14T08:00:00.000Z",
        lastSuccessAt: "2026-06-14T08:00:00.000Z",
        lastCount: 1,
        consecutiveFailures: 0
      }
    ]);

    const bundle = await refreshWeekBundle({
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      cacheStore,
      adapters: [
        {
          name: "Recovering Source",
          url: "https://example.com/recovering",
          type: "activity",
          async fetchItems() {
            throw new Error("blocked");
          }
        }
      ],
      now: () => new Date("2026-06-15T08:00:00.000Z")
    });

    expect(bundle.items[0].title).toBe("Cached Harbour Concert");
    expect(bundle.statuses[0].freshness).toBe("stale");
  });
});

function createMemoryCache(bundle?: CachedWeekBundle, records: SourceHealthRecord[] = []): WeekCacheStore & { records: SourceHealthRecord[] } {
  return {
    records,
    async readWeek(weekStart) {
      return bundle?.weekStart === weekStart ? bundle : undefined;
    },
    async writeWeek(nextBundle) {
      bundle = nextBundle;
    },
    async readSourceHealth() {
      return records;
    },
    async writeSourceHealth(nextRecords) {
      records.splice(0, records.length, ...nextRecords);
    }
  };
}
