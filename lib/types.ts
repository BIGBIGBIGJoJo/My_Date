export type ItemType = "activity" | "restaurant";

export type Mode = "balanced" | "premium" | "budget";

export type PriceBand = "free" | "$" | "$$" | "$$$" | "$$$$" | "unknown";

export type IndoorOutdoor = "indoor" | "outdoor" | "both" | "unknown";

export type SourceStatusName = "ok" | "empty" | "error";

export type SourceFreshness = "fresh" | "stale" | "unavailable";

export type SourceTag = {
  label: string;
  url: string;
};

export type DateItem = {
  id: string;
  type: ItemType;
  title: string;
  titleZh?: string;
  summary: string;
  whyByMode: Record<Mode, string>;
  dateLabel: string;
  rawDateText?: string;
  startDate?: string;
  endDate?: string;
  area: string;
  location?: string;
  priceBand: PriceBand;
  indoorOutdoor: IndoorOutdoor;
  vibeTags: string[];
  sourceTags: SourceTag[];
  sourceUrl: string;
  detailsUrl?: string;
  fetchedAt: string;
  scores: Record<Mode, number>;
  scoreBreakdown: ScoreBreakdown;
};

export type RawDateItem = Omit<DateItem, "id" | "whyByMode" | "scores" | "scoreBreakdown"> & {
  id?: string;
  whyByMode?: Partial<Record<Mode, string>>;
  scores?: Partial<Record<Mode, number>>;
  sourceConfidence?: number;
};

export type ScoreBreakdown = {
  romanceFit: number;
  logistics: number;
  budgetFit: number;
  sourceConfidence: number;
  freshness: number;
  modeFit: Record<Mode, number>;
};

export type SourceStatus = {
  source: string;
  status: SourceStatusName;
  count: number;
  url: string;
  message?: string;
  lastCheckedAt?: string;
  lastSuccessAt?: string;
  lastErrorAt?: string;
  consecutiveFailures?: number;
  freshness?: SourceFreshness;
};

export type SourceHealthRecord = {
  source: string;
  url: string;
  status: SourceStatusName;
  lastCheckedAt: string;
  lastSuccessAt?: string;
  lastErrorAt?: string;
  lastCount: number;
  lastMessage?: string;
  consecutiveFailures: number;
};

export type SourceResult = {
  source: string;
  url: string;
  items: RawDateItem[];
};

export type SourceAdapter = {
  name: string;
  url: string;
  type: ItemType;
  fetchItems: (context: FetchContext) => Promise<RawDateItem[]>;
};

export type FetchContext = {
  weekStart: string;
  weekEnd: string;
  fetchedAt: string;
  fetchHtml: (url: string) => Promise<string>;
};

export type WeekData = {
  weekStart: string;
  weekEnd: string;
  mode: Mode;
  generatedAt: string;
  items: DateItem[];
  statuses: SourceStatus[];
  cache: {
    hit: boolean;
    refreshedAt: string;
  };
};

export type CachedWeekBundle = {
  weekStart: string;
  weekEnd: string;
  refreshedAt: string;
  items: DateItem[];
  statuses: SourceStatus[];
};
