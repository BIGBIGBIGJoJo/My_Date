import { describe, expect, it } from "vitest";
import { finalizeItem, hasFirstScreenDiversity, sortByMode } from "../lib/scoring";
import type { RawDateItem } from "../lib/types";

const fetchedAt = new Date().toISOString();

describe("recommendation scoring", () => {
  it("uses source confidence as a deterministic tie-breaker", () => {
    const singleSource = finalizeItem(
      rawItem({
        title: "Central Wine Bar",
        sourceTags: [{ label: "Guide A", url: "https://example.com/a" }],
        scores: { premium: 90 }
      })
    );
    const multiSource = finalizeItem(
      rawItem({
        title: "Central Wine Bar Plus",
        sourceTags: [
          { label: "Guide A", url: "https://example.com/a" },
          { label: "Guide B", url: "https://example.com/b" }
        ],
        scores: { premium: 90 }
      })
    );

    expect(sortByMode([singleSource, multiSource], "premium")[0].id).toBe(multiSource.id);
  });

  it("promotes result-type diversity into the first screen when both types exist", () => {
    const restaurants = Array.from({ length: 9 }, (_, index) =>
      finalizeItem(
        rawItem({
          title: `Premium Restaurant ${index + 1}`,
          type: "restaurant",
          priceBand: "$$$$",
          scores: { premium: 96 }
        })
      )
    );
    const activity = finalizeItem(
      rawItem({
        title: "Harbour Gallery Walk",
        type: "activity",
        priceBand: "free",
        scores: { premium: 60 }
      })
    );

    const sorted = sortByMode([...restaurants, activity], "premium");

    expect(hasFirstScreenDiversity(sorted)).toBe(true);
    expect(sorted.slice(0, 9).some((item) => item.type === "activity")).toBe(true);
  });
});

function rawItem(overrides: Partial<RawDateItem> = {}): RawDateItem {
  return {
    type: "restaurant",
    title: "Date Pick",
    summary: "A romantic harbour-view dining pick with wine and polished service.",
    dateLabel: "Weekly dining pick",
    area: "Central",
    location: "Central",
    priceBand: "$$$",
    indoorOutdoor: "indoor",
    vibeTags: ["premium dining", "harbour view"],
    sourceTags: [{ label: "Guide", url: "https://example.com" }],
    sourceUrl: "https://example.com",
    detailsUrl: "https://example.com/details",
    fetchedAt,
    ...overrides
  };
}
