import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cachedWeekBundleSchema } from "./schemas";
import type { CachedWeekBundle, SourceHealthRecord } from "./types";

export type WeekCacheStore = {
  readWeek: (weekStart: string) => Promise<CachedWeekBundle | undefined>;
  writeWeek: (bundle: CachedWeekBundle) => Promise<void>;
  readSourceHealth: () => Promise<SourceHealthRecord[]>;
  writeSourceHealth: (records: SourceHealthRecord[]) => Promise<void>;
};

const cacheDir = path.join(process.cwd(), ".cache", "date-app");
const healthPath = path.join(cacheDir, "source-health.json");

export function getWeekCacheStore(): WeekCacheStore {
  return filesystemWeekCacheStore;
}

const filesystemWeekCacheStore: WeekCacheStore = {
  async readWeek(weekStart) {
    try {
      const raw = await readFile(cachePath(weekStart), "utf8");
      const parsed = cachedWeekBundleSchema.safeParse(JSON.parse(raw));
      if (parsed.success && parsed.data.weekStart === weekStart) {
        return parsed.data as CachedWeekBundle;
      }
    } catch {
      return undefined;
    }
    return undefined;
  },

  async writeWeek(bundle) {
    await writeCacheFile(cachePath(bundle.weekStart), bundle);
  },

  async readSourceHealth() {
    try {
      const raw = await readFile(healthPath, "utf8");
      const parsed = JSON.parse(raw) as SourceHealthRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  async writeSourceHealth(records) {
    await writeCacheFile(healthPath, records);
  }
};

async function writeCacheFile(filePath: string, value: unknown): Promise<void> {
  try {
    await mkdir(cacheDir, { recursive: true });
    await writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
  } catch {
    // Cache persistence is optional; the API still returns freshly fetched data.
  }
}

function cachePath(weekStart: string): string {
  return path.join(cacheDir, `${weekStart}.json`);
}
