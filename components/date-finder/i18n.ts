import type { DateItem, Mode, SourceStatus } from "../../lib/types";

export type Language = "en" | "zh";

export const ui = {
  en: {
    languageLabel: "Language",
    switchLanguage: "繁中",
    skipToRecommendations: "Skip to recommendations",
    heroEyebrow: "HK Couples Weekly",
    heroTitle: "A date, picked for next week.",
    heroLede: "Real-source activities and date-night restaurants for",
    heroSourceNote: "Every card keeps its source label and original link.",
    weeklyControls: "Weekly controls",
    week: "Week",
    refresh: "Refresh",
    refreshing: "Refreshing",
    priority: "Priority / Sorting",
    recommendationMode: "Recommendation mode",
    resultType: "Result type",
    all: "All",
    activities: "Activities",
    restaurants: "Restaurants",
    filters: "Filters",
    active: "active",
    date: "Date",
    area: "Area",
    budget: "Budget",
    vibe: "Vibe",
    setting: "Setting",
    source: "Source",
    allDates: "All dates",
    allAreas: "All areas",
    allBudgets: "All budgets",
    allVibes: "All vibes",
    indoorOutdoor: "Indoor / outdoor",
    allSources: "All sources",
    clear: "Clear",
    search: "Search",
    filterOptions: "Filters",
    searchPlaceholder: "Search vibe, area, place...",
    sourceStatus: "Source status",
    sources: "Sources",
    loadedFromCache: "Loaded from server cache",
    freshScan: "Fresh public-source scan",
    updated: "Updated",
    loading: "loading",
    ok: "ok",
    needsAttention: "needs attention",
    fresh: "fresh",
    stale: "stale",
    unavailable: "unavailable",
    recommendations: "Recommendations",
    loadingPicks: "Loading real-source picks...",
    listingsFor: "listings for",
    scoreLegend: "Score shown is mode-specific",
    browsingSources: "Browsing trusted HK sources...",
    errorPrefix: "Unable to load weekly recommendations",
    emptyTitle: "No matching listings",
    emptyDescription: "Try clearing filters, switching mode, or refreshing the week.",
    activity: "Activity",
    restaurant: "Restaurant",
    sourceBacked: "Source-backed",
    locationMissing: "Not listed by parsed source",
    modeScore: "Mode score",
    recommendationQuality: "Recommendation quality",
    sourceNote: "Source note",
    openDetails: "Open details",
    closeDetails: "Close details",
    sourceLink: "Source",
    recommendation: "recommendation",
    settingUnknown: "Setting unknown",
    indoor: "Indoor",
    outdoor: "Outdoor",
    both: "Indoor + outdoor",
    photoAlt: "Victoria Harbour skyline at night from Victoria Peak",
    photoCredit: "Victoria Peak panorama via Wikimedia Commons"
  },
  zh: {
    languageLabel: "語言",
    switchLanguage: "EN",
    skipToRecommendations: "跳到約會推介",
    heroEyebrow: "香港情侶週報",
    heroTitle: "下週約會，一頁揀好。",
    heroLede: "為你整理下週的公開來源活動及約會餐廳，日期為",
    heroSourceNote: "每張卡都保留資料來源標籤及原文連結。",
    weeklyControls: "每週控制",
    week: "週期",
    refresh: "重新整理",
    refreshing: "整理中",
    priority: "排序模式",
    recommendationMode: "推薦模式",
    resultType: "結果類型",
    all: "全部",
    activities: "活動",
    restaurants: "餐廳",
    filters: "篩選",
    active: "項已啟用",
    date: "日期",
    area: "地區",
    budget: "預算",
    vibe: "氛圍",
    setting: "場景",
    source: "來源",
    allDates: "所有日期",
    allAreas: "所有地區",
    allBudgets: "所有預算",
    allVibes: "所有氛圍",
    indoorOutdoor: "室內 / 戶外",
    allSources: "所有來源",
    clear: "清除",
    search: "搜尋",
    filterOptions: "篩選選項",
    searchPlaceholder: "搜尋氛圍、地區、地點……",
    sourceStatus: "來源狀態",
    sources: "資料來源",
    loadedFromCache: "已載入伺服器快取",
    freshScan: "最新公開來源掃描",
    updated: "更新於",
    loading: "載入中",
    ok: "正常",
    needsAttention: "個需要留意",
    fresh: "最新",
    stale: "舊資料",
    unavailable: "暫不可用",
    recommendations: "約會推介",
    loadingPicks: "正在載入真實來源推介……",
    listingsFor: "個推介 ·",
    scoreLegend: "分數按目前模式計算",
    browsingSources: "正在瀏覽可信的香港來源……",
    errorPrefix: "未能載入每週約會推介",
    emptyTitle: "沒有符合條件的推介",
    emptyDescription: "你可以清除篩選、切換模式，或重新整理本週資料。",
    activity: "活動",
    restaurant: "餐廳",
    sourceBacked: "有來源支持",
    locationMissing: "來源未列出地點",
    modeScore: "模式分數",
    recommendationQuality: "推介資料完整度",
    sourceNote: "來源備註",
    openDetails: "開啟詳情",
    closeDetails: "關閉詳情",
    sourceLink: "來源",
    recommendation: "推介",
    settingUnknown: "場景未知",
    indoor: "室內",
    outdoor: "戶外",
    both: "室內 + 戶外",
    photoAlt: "從太平山眺望維多利亞港夜景",
    photoCredit: "太平山全景圖，圖片來源：維基共享資源"
  }
} as const;

export function modeName(mode: Mode, language: Language): string {
  const names: Record<Language, Record<Mode, string>> = {
    en: { balanced: "Balanced", premium: "Premium", budget: "Budget" },
    zh: { balanced: "平衡浪漫", premium: "高質浪漫", budget: "輕預算" }
  };
  return names[language][mode];
}

export function modeHelper(mode: Mode, language: Language): string {
  const helpers: Record<Language, Record<Mode, string>> = {
    en: {
      balanced: "Atmosphere, logistics, value, and conversation appeal in balance",
      premium: "Prioritises polished dining, views, and special experiences",
      budget: "Prioritises free, easy, and lower-pressure date options"
    },
    zh: {
      balanced: "平均考慮氛圍、交通、預算及話題感",
      premium: "優先顯示精緻餐飲、景觀及特別體驗",
      budget: "優先顯示免費、平實及低壓力的約會選擇"
    }
  };
  return helpers[language][mode];
}

export function localizedWhy(item: DateItem, mode: Mode, language: Language): string {
  return language === "zh" ? item.whyByModeZh?.[mode] ?? item.whyByMode[mode] : item.whyByMode[mode];
}

export function localizedWarning(warning: string, language: Language): string {
  if (language === "en") return warning;
  const translations: Record<string, string> = {
    "Activity has no parsed start date.": "活動未能解析開始日期。",
    "area is unknown.": "地區未知。",
    "priceBand is unknown.": "預算級別未知。",
    "indoorOutdoor is unknown.": "場景未知。",
    "detailsUrl is unknown.": "未有獨立詳情連結。",
    "Foodie guide does not provide a dated listing window.": "Foodie 指南沒有提供活動日期範圍。",
    "OpenRice result date and location are not explicitly structured in the listing link.": "OpenRice 連結沒有明確列出日期及地區。",
    "BrandHK listing has no explicit location.": "BrandHK listing 沒有明確地點。",
    "HKTB location and setting are inferred from event text.": "HKTB 地點及場景由活動文字推斷。",
    "LCSD location and setting are inferred from listing text.": "LCSD 地點及場景由 listing 文字推斷。"
  };
  return translations[warning] ?? warning;
}

export function localizedSourceMessage(status: SourceStatus, language: Language): string {
  if (language === "en") {
    return status.message ?? status.source;
  }
  if (status.status === "empty") {
    return "本週沒有解析到符合條件的項目。";
  }
  if (status.message?.includes("403")) {
    return "來源拒絕存取（HTTP 403）。";
  }
  if (status.status === "error") {
    return "來源暫時無法讀取。";
  }
  return status.message ?? status.source;
}
