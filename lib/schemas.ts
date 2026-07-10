import { z } from "zod";

export const modeSchema = z.enum(["balanced", "premium", "budget"]);

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

const sourceStatusSchema = z
  .object({
    source: z.string(),
    status: z.enum(["ok", "empty", "error"]),
    count: z.number(),
    url: z.string(),
    message: z.string().optional(),
    lastCheckedAt: z.string().optional(),
    lastSuccessAt: z.string().optional(),
    lastErrorAt: z.string().optional(),
    consecutiveFailures: z.number().optional(),
    freshness: z.enum(["fresh", "stale", "unavailable"]).optional()
  })
  .passthrough();

const cachedItemSchema = z
  .object({
    id: z.string(),
    type: z.enum(["activity", "restaurant"]),
    title: z.string(),
    summary: z.string(),
    dateLabel: z.string(),
    area: z.string(),
    priceBand: z.enum(["free", "$", "$$", "$$$", "$$$$", "unknown"]),
    indoorOutdoor: z.enum(["indoor", "outdoor", "both", "unknown"]),
    vibeTags: z.array(z.string()),
    sourceTags: z.array(z.object({ label: z.string(), url: z.string() })),
    sourceUrl: z.string(),
    fetchedAt: z.string(),
    scores: z.object({
      balanced: z.number(),
      premium: z.number(),
      budget: z.number()
    })
  })
  .passthrough();

export const weekQuerySchema = z.object({
  start: isoDateSchema.optional(),
  mode: modeSchema.optional().default("balanced")
});

export const refreshQuerySchema = z.object({
  start: isoDateSchema.optional()
});

export const cachedWeekBundleSchema = z
  .object({
    weekStart: isoDateSchema,
    weekEnd: isoDateSchema,
    refreshedAt: z.string(),
    items: z.array(cachedItemSchema),
    statuses: z.array(sourceStatusSchema)
  })
  .passthrough();
