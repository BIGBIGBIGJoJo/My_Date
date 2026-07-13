import { describe, expect, it } from "vitest";
import { buildItemQuality, validateRawDateItem } from "../lib/item-quality";
import type { RawDateItem } from "../lib/types";

describe("item quality", () => {
  it("rejects malformed activity dates and undated activities", () => {
    expect(validateRawDateItem(rawItem({ startDate: "2026-02-30", endDate: "2026-03-01" }))).toMatchObject({
      success: false
    });
    expect(validateRawDateItem(rawItem({ startDate: undefined, endDate: undefined }))).toMatchObject({
      success: false
    });
  });

  it("keeps unknown optional fields neutral and records warnings", () => {
    const quality = buildItemQuality(
      rawItem({
        type: "restaurant",
        priceBand: "unknown",
        indoorOutdoor: "unknown",
        area: "Hong Kong",
        detailsUrl: undefined
      })
    );

    expect(quality.fieldConfidence.priceBand).toBe("unknown");
    expect(quality.fieldConfidence.area).toBe("unknown");
    expect(quality.warnings).toEqual(expect.arrayContaining(["priceBand is unknown.", "area is unknown."]));
    expect(quality.completeness).toBeLessThan(100);
  });
});

function rawItem(overrides: Partial<RawDateItem> = {}): RawDateItem {
  return {
    type: "activity",
    title: "Harbour walk",
    summary: "A public walk by the harbour.",
    dateLabel: "Mar 1",
    startDate: "2026-03-01",
    endDate: "2026-03-01",
    area: "Central",
    priceBand: "free",
    indoorOutdoor: "outdoor",
    vibeTags: ["harbour view"],
    sourceTags: [{ label: "Guide", url: "https://example.com/source" }],
    sourceUrl: "https://example.com/source",
    detailsUrl: "https://example.com/details",
    fetchedAt: "2026-02-20T00:00:00.000Z",
    ...overrides
  };
}
