import { describe, expect, it } from "vitest";
import { getWeekData } from "../lib/week-service";

const liveDescribe = process.env.LIVE_SOURCE_SMOKE === "1" ? describe : describe.skip;

liveDescribe("live source smoke", () => {
  it("reports source health without failing when individual public sources block parsing", async () => {
    const data = await getWeekData({
      start: "2026-06-22",
      forceRefresh: true
    });

    console.info(
      data.statuses.map((status) => ({
        source: status.source,
        status: status.status,
        count: status.count,
        freshness: status.freshness,
        message: status.message
      }))
    );

    expect(data.statuses.length).toBeGreaterThan(0);
    expect(data.statuses.every((status) => status.source && status.url)).toBe(true);
  });
});
