import { expect, test } from "@playwright/test";

const mockPayload = {
  weekStart: "2026-06-22",
  weekEnd: "2026-06-28",
  mode: "balanced",
  generatedAt: "2026-06-15T08:00:00.000Z",
  cache: { hit: false, refreshedAt: "2026-06-15T08:00:00.000Z" },
  statuses: [
    { source: "BrandHK What’s On", status: "ok", count: 1, url: "https://www.brandhk.gov.hk/en/mega-event/what%27s-on-in-hong-kong" },
    { source: "OpenRice Romantic Dining", status: "empty", count: 0, url: "https://www.openrice.com/en/hongkong/restaurants/good-for/romantic-dining" },
    { source: "Foodie HK Restaurant Guide", status: "ok", count: 1, url: "https://www.afoodieworld.com/blog/2026/05/22/best-restaurants-hong-kong/" }
  ],
  items: [
    {
      id: "dragon-boat",
      type: "activity",
      title: "Hong Kong International Dragon Boat Races 2026",
      summary: "Harbour races at Tsim Sha Tsui Promenade.",
      whyByMode: {
        balanced: "Balanced pick: energetic harbour atmosphere with easy conversation.",
        premium: "Premium pick: pair it with a harbour-view dinner.",
        budget: "Budget pick: public harbour viewing keeps the spend low."
      },
      dateLabel: "Jun 27 - Jun 28",
      startDate: "2026-06-27",
      endDate: "2026-06-28",
      area: "Tsim Sha Tsui",
      location: "Tsim Sha Tsui Promenade",
      priceBand: "free",
      indoorOutdoor: "outdoor",
      vibeTags: ["festival", "harbour view"],
      sourceTags: [{ label: "BrandHK", url: "https://www.brandhk.gov.hk/en/mega-event/what%27s-on-in-hong-kong" }],
      sourceUrl: "https://www.brandhk.gov.hk/en/mega-event/what%27s-on-in-hong-kong",
      detailsUrl: "https://example.com/dragon",
      fetchedAt: "2026-06-15T08:00:00.000Z",
      scores: { balanced: 88, premium: 70, budget: 94 },
      scoreBreakdown: {
        romanceFit: 86,
        logistics: 88,
        budgetFit: 96,
        sourceConfidence: 78,
        freshness: 100,
        modeFit: { balanced: 88, premium: 70, budget: 94 }
      }
    },
    {
      id: "roganic",
      type: "restaurant",
      title: "Roganic",
      summary: "A polished tasting-menu restaurant in Causeway Bay.",
      whyByMode: {
        balanced: "Balanced pick: food story and calm setting.",
        premium: "Premium pick: tasting menu and fine-dining cues.",
        budget: "Budget pick: less budget-friendly than casual dim sum."
      },
      dateLabel: "Weekly dining pick",
      area: "Causeway Bay",
      location: "Causeway Bay",
      priceBand: "$$$$",
      indoorOutdoor: "indoor",
      vibeTags: ["premium dining"],
      sourceTags: [{ label: "Foodie HK", url: "https://www.afoodieworld.com/blog/2026/05/22/best-restaurants-hong-kong/" }],
      sourceUrl: "https://www.afoodieworld.com/blog/2026/05/22/best-restaurants-hong-kong/",
      detailsUrl: "https://example.com/roganic",
      fetchedAt: "2026-06-15T08:00:00.000Z",
      scores: { balanced: 76, premium: 96, budget: 44 },
      scoreBreakdown: {
        romanceFit: 94,
        logistics: 76,
        budgetFit: 42,
        sourceConfidence: 80,
        freshness: 100,
        modeFit: { balanced: 76, premium: 96, budget: 44 }
      }
    }
  ]
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/week**", async (route) => {
    await route.fulfill({ json: mockPayload });
  });
  await page.route("**/api/refresh**", async (route) => {
    await route.fulfill({ json: { ...mockPayload, cache: { hit: false, refreshedAt: "2026-06-15T09:00:00.000Z" } } });
  });
});

test("renders filters, source tags, and details panel", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /下週約會/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /活動/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "BrandHK", exact: true })).toBeVisible();

  await page.getByRole("button", { name: /高質浪漫/ }).click();
  await expect(page.getByRole("heading", { name: "高質浪漫" })).toBeVisible();
  await expect(page.getByText("Premium").first()).toBeVisible();

  await page.getByText(/Filters \/ 篩選/).click();
  await expect(page.getByLabel("地區 Area")).toBeVisible();
  await page.getByLabel("地區 Area").selectOption("Causeway Bay");
  await expect(page.getByRole("heading", { name: "Roganic" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Dragon Boat/ })).toHaveCount(0);

  await page.getByText(/Sources \/ 資料來源/).click();
  await expect(page.getByRole("link", { name: /OpenRice Romantic Dining/ })).toBeVisible();

  await page.getByRole("button", { name: "Details" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText(/Romance 94/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Source: Foodie HK/ })).toBeVisible();
});
