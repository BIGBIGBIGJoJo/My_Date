import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseBrandHk } from "../lib/sources/brandhk";
import { parseFoodie } from "../lib/sources/foodie";
import { parseHktb } from "../lib/sources/hktb";
import { parseLcsd } from "../lib/sources/lcsd";
import { parseOpenRice } from "../lib/sources/openrice";
import { parseWestK } from "../lib/sources/westk";

const fetchedAt = "2026-06-15T08:00:00.000Z";

describe("source adapters", () => {
  it("extracts dated BrandHK events that overlap the week", () => {
    const html = fixture("brandhk.html");
    const items = parseBrandHk(html, {
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      fetchedAt
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "activity",
      title: "Hong Kong International Dragon Boat Races 2026",
      startDate: "2026-06-27",
      endDate: "2026-06-28",
      area: "Tsim Sha Tsui"
    });
    expect(items[0].sourceTags[0].label).toBe("BrandHK");
  });

  it("extracts restaurant recommendations from Foodie guide structure", () => {
    const html = fixture("foodie.html");
    const items = parseFoodie(html, { fetchedAt });

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      type: "restaurant",
      title: "Roganic",
      area: "Causeway Bay",
      dateLabel: "Weekly dining pick"
    });
    expect(items[1].vibeTags).toContain("local flavour");
  });

  it("extracts HKTB events from public date lines", () => {
    const html = fixture("hktb.html");
    const items = parseHktb(html, {
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      fetchedAt
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "activity",
      title: "Harbour Jazz Nights",
      startDate: "2026-06-22",
      endDate: "2026-06-28"
    });
    expect(items[0].sourceTags[0].label).toBe("HKTB");
  });

  it("extracts LCSD dated cultural listings", () => {
    const html = fixture("lcsd.html");
    const items = parseLcsd(html, {
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      fetchedAt
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "activity",
      title: "Museum Garden Concert",
      startDate: "2026-06-27",
      endDate: "2026-06-27"
    });
    expect(items[0].sourceTags[0].label).toBe("LCSD");
  });

  it("extracts WestK JSON-LD events when the source page exposes structured data", () => {
    const html = fixture("westk.html");
    const items = parseWestK(html, {
      weekStart: "2026-06-22",
      weekEnd: "2026-06-28",
      fetchedAt
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "activity",
      title: "West Kowloon Sunset Cinema",
      area: "West Kowloon",
      location: "West Kowloon Art Park"
    });
    expect(items[0].detailsUrl).toContain("sunset-cinema");
  });

  it("extracts best-effort OpenRice romantic dining links", () => {
    const html = fixture("openrice.html");
    const items = parseOpenRice(html, { fetchedAt });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: "restaurant",
      title: "Harbour Table",
      area: "Central",
      dateLabel: "Weekly romantic dining pick"
    });
    expect(items[0].sourceTags[0].label).toBe("OpenRice");
  });

  it("uses OpenRice listing cards and ignores photo counts and utility links", () => {
    const html = fixture("openrice-noisy.html");
    const items = parseOpenRice(html, { fetchedAt });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: "Harlan's",
      area: "Tsim Sha Tsui",
      location: "Tsim Sha Tsui",
      priceBand: "$$$",
      detailsUrl: "https://www.openrice.com/en/hongkong/r-harlans-tsim-sha-tsui-international-fine-dining-r47670/"
    });
    expect(items[0].summary).not.toContain("+8.8K");
  });

  it("parses HKTB reader fallback date and detail-link layout", () => {
    const items = parseHktb(fixture("hktb-reader.md"), {
      weekStart: "2026-07-20",
      weekEnd: "2026-07-26",
      fetchedAt
    });

    expect(items).toHaveLength(2);
    expect(items[1]).toMatchObject({
      title: "27th Ani-Com & Games Hong Kong 2026",
      startDate: "2026-07-24",
      endDate: "2026-07-28",
      detailsUrl: "https://www.discoverhongkong.com/eng/events/event.id2.ani-com.html"
    });
  });

  it("parses LCSD structured event cards", () => {
    const items = parseLcsd(fixture("lcsd-structured.html"), {
      weekStart: "2026-07-20",
      weekEnd: "2026-07-26",
      fetchedAt
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: "International Arts Carnival 2026",
      startDate: "2026-07-10",
      endDate: "2026-08-16",
      detailsUrl: "https://www.hkiac.gov.hk/2026/en/stage.html"
    });
  });

  it("parses WestK reader fallback date and venue layout", () => {
    const items = parseWestK(fixture("westk-reader.md"), {
      weekStart: "2026-07-20",
      weekEnd: "2026-07-26",
      fetchedAt
    });

    expect(items).toHaveLength(2);
    expect(items.find((item) => item.title === "Island of Farewell")).toMatchObject({
      title: "Island of Farewell",
      startDate: "2026-07-25",
      endDate: "2026-07-25",
      location: "Xiqu Centre",
      detailsUrl: "https://www.westk.hk/en/event/island"
    });
  });
});

function fixture(name: string): string {
  return readFileSync(path.join(process.cwd(), "tests", "fixtures", name), "utf8");
}
