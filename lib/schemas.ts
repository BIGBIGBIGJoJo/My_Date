import { z } from "zod";
import { isValidIsoDate } from "./date";

export const modeSchema = z.enum(["balanced", "premium", "budget"]);

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD")
  .refine(isValidIsoDate, "must be a valid calendar date");

const fieldProvenanceSchema = z.enum(["source", "inferred", "unknown"]);

export const itemQualitySchema = z.object({
  completeness: z.number().min(0).max(100),
  fieldConfidence: z.object({
    date: fieldProvenanceSchema,
    area: fieldProvenanceSchema,
    priceBand: fieldProvenanceSchema,
    indoorOutdoor: fieldProvenanceSchema,
    detailsUrl: fieldProvenanceSchema
  }),
  warnings: z.array(z.string())
});

const rawItemQualitySchema = z.object({
  completeness: z.number().min(0).max(100).optional(),
  fieldConfidence: z
    .object({
      date: fieldProvenanceSchema.optional(),
      area: fieldProvenanceSchema.optional(),
      priceBand: fieldProvenanceSchema.optional(),
      indoorOutdoor: fieldProvenanceSchema.optional(),
      detailsUrl: fieldProvenanceSchema.optional()
    })
    .optional(),
  warnings: z.array(z.string()).optional()
});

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
    quality: itemQualitySchema.optional(),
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
    schemaVersion: z.number().optional(),
    weekStart: isoDateSchema,
    weekEnd: isoDateSchema,
    refreshedAt: z.string(),
    items: z.array(cachedItemSchema),
    sourceSnapshots: z.record(z.string(), z.array(cachedItemSchema)).optional(),
    statuses: z.array(sourceStatusSchema)
  })
  .passthrough();

export const rawDateItemSchema = z.object({
  type: z.enum(["activity", "restaurant"]),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  dateLabel: z.string().trim().min(1),
  rawDateText: z.string().optional(),
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.optional(),
  area: z.string().trim().min(1),
  location: z.string().optional(),
  priceBand: z.enum(["free", "$", "$$", "$$$", "$$$$", "unknown"]),
  indoorOutdoor: z.enum(["indoor", "outdoor", "both", "unknown"]),
  vibeTags: z.array(z.string()),
  sourceTags: z.array(z.object({ label: z.string().trim().min(1), url: z.string().url() })).min(1),
  sourceUrl: z.string().url(),
  detailsUrl: z.string().url().optional(),
  fetchedAt: z.string(),
  quality: rawItemQualitySchema.optional(),
  whyByMode: z.record(z.enum(["balanced", "premium", "budget"]), z.string()).optional(),
  id: z.string().optional()
});
