import type { Mode } from "../../lib/types";

export type Tab = "all" | "activity" | "restaurant";

export type Filters = {
  day: string;
  area: string;
  priceBand: string;
  vibe: string;
  indoorOutdoor: string;
  source: string;
  query: string;
};

export type ModeLabel = {
  zh: string;
  en: string;
  helper: string;
  helperEn: string;
};

export const blankFilters: Filters = {
  day: "all",
  area: "all",
  priceBand: "all",
  vibe: "all",
  indoorOutdoor: "all",
  source: "all",
  query: ""
};

export const modeLabels: Record<Mode, ModeLabel> = {
  balanced: {
    zh: "平衡浪漫",
    en: "Balanced",
    helper: "氛圍、交通、預算和話題感平均排序",
    helperEn: "Balances atmosphere, logistics, value, and conversation appeal"
  },
  premium: {
    zh: "高質浪漫",
    en: "Premium",
    helper: "優先顯示精緻餐飲、景觀和特別體驗",
    helperEn: "Prioritises polished dining, views, and special experiences"
  },
  budget: {
    zh: "輕預算",
    en: "Budget",
    helper: "優先顯示免費、平實、低壓力的約會選擇",
    helperEn: "Prioritises free, easy, and lower-pressure date options"
  }
};
