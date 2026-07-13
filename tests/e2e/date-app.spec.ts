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
      whyByModeZh: {
        balanced: "平衡選擇：海港氣氛有活力，亦方便聊天。",
        premium: "高質選擇：可配搭海景晚餐。",
        budget: "輕預算選擇：公開海旁觀賞，消費較低。"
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
      quality: {
        completeness: 96,
        fieldConfidence: { date: "source", area: "source", priceBand: "inferred", indoorOutdoor: "inferred", detailsUrl: "source" },
        warnings: []
      },
      scoreBreakdown: {
        romanceFit: 86,
        logistics: 88,
        budgetFit: 96,
        sourceConfidence: 78,
        completeness: 96,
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
      whyByModeZh: {
        balanced: "平衡選擇：餐飲故事豐富，環境寧靜。",
        premium: "高質選擇：品嚐菜單及精緻餐飲體驗。",
        budget: "輕預算選擇：相比休閒點心，預算要求較高。"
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
      quality: {
        completeness: 90,
        fieldConfidence: { date: "unknown", area: "inferred", priceBand: "inferred", indoorOutdoor: "inferred", detailsUrl: "source" },
        warnings: []
      },
      scoreBreakdown: {
        romanceFit: 94,
        logistics: 76,
        budgetFit: 42,
        sourceConfidence: 80,
        completeness: 90,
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

  await expect(page.getByRole("button", { name: /繁中/ })).toBeVisible();
  await page.getByRole("button", { name: /繁中/ }).click();
  await expect(page.getByRole("heading", { name: /下週約會/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /活動/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "BrandHK", exact: true })).toBeVisible();

  await page.getByRole("button", { name: /高質浪漫/ }).click();
  await expect(page.getByRole("heading", { name: "高質浪漫" })).toBeVisible();
  await expect(page.getByText("Premium").first()).toBeVisible();

  await page.getByText("篩選").click();
  await expect(page.getByLabel("地區")).toBeVisible();
  await page.getByLabel("地區").selectOption("Causeway Bay");
  await expect(page.getByRole("heading", { name: "Roganic" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Dragon Boat/ })).toHaveCount(0);

  await page.getByText("資料來源").click();
  await expect(page.getByRole("link", { name: /OpenRice Romantic Dining/ })).toBeVisible();

  await page.getByRole("button", { name: /開啟詳情/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText(/高質選擇/)).toBeVisible();
  await expect(page.getByRole("link", { name: /來源: Foodie HK/ })).toBeVisible();
});
