import type { SourceFreshness, SourceHealthRecord, SourceStatus } from "./types";

const STALE_AFTER_MS = 1000 * 60 * 60 * 24 * 7;

export function updateSourceHealth(
  statuses: SourceStatus[],
  previousRecords: SourceHealthRecord[],
  checkedAt: string
): { statuses: SourceStatus[]; records: SourceHealthRecord[] } {
  const previousBySource = new Map(previousRecords.map((record) => [record.source, record]));
  const updatedRecords = new Map(previousBySource);

  const enriched = statuses.map((status) => {
    const previous = previousBySource.get(status.source);
    const isOk = status.status === "ok";
    const isFailure = status.status === "error";
    const lastSuccessAt = isOk ? checkedAt : previous?.lastSuccessAt;
    const lastErrorAt = isFailure ? checkedAt : previous?.lastErrorAt;
    const consecutiveFailures = isFailure ? (previous?.consecutiveFailures ?? 0) + 1 : 0;

    const record: SourceHealthRecord = {
      source: status.source,
      url: status.url,
      status: status.status,
      lastCheckedAt: checkedAt,
      lastSuccessAt,
      lastErrorAt,
      lastCount: status.count,
      lastMessage: status.message,
      consecutiveFailures
    };
    updatedRecords.set(status.source, record);

    return {
      ...status,
      lastCheckedAt: checkedAt,
      lastSuccessAt,
      lastErrorAt,
      consecutiveFailures,
      freshness: getFreshness(status.status, lastSuccessAt, checkedAt)
    };
  });

  return {
    statuses: enriched,
    records: [...updatedRecords.values()]
  };
}

function getFreshness(status: SourceStatus["status"], lastSuccessAt: string | undefined, checkedAt: string): SourceFreshness {
  if (status === "ok") {
    return "fresh";
  }
  if (!lastSuccessAt) {
    return "unavailable";
  }
  const lastSuccess = new Date(lastSuccessAt).getTime();
  const checked = new Date(checkedAt).getTime();
  if (Number.isNaN(lastSuccess) || Number.isNaN(checked)) {
    return "unavailable";
  }
  return checked - lastSuccess <= STALE_AFTER_MS ? "stale" : "unavailable";
}
