import { Search, SlidersHorizontal, Sparkles, Ticket, Utensils, X } from "lucide-react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { IndoorOutdoor, Mode } from "../../lib/types";
import { blankFilters, modeLabels, type Filters, type Tab } from "./types";
import { settingLabel } from "./utils";

type FilterOptions = {
  areas: string[];
  priceBands: string[];
  vibes: string[];
  indoorOutdoor: string[];
  sources: string[];
};

export function ControlsPanel({
  counts,
  days,
  filterOptions,
  filters,
  mode,
  setFilters,
  setMode,
  setTab,
  tab
}: {
  counts: Record<Tab, number>;
  days: Array<{ iso: string; label: string }>;
  filterOptions: FilterOptions;
  filters: Filters;
  mode: Mode;
  setFilters: Dispatch<SetStateAction<Filters>>;
  setMode: (mode: Mode) => void;
  setTab: (tab: Tab) => void;
  tab: Tab;
}) {
  const activeFilterCount = getActiveFilterCount(filters);

  return (
    <section className="control-band" aria-label="Recommendation controls">
      <div className="control-top">
        <ModeSelector mode={mode} setMode={setMode} />
        <label className="search-field compact">
          <Search aria-hidden="true" size={17} />
          <span className="sr-only">Search</span>
          <input
            value={filters.query}
            onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
            placeholder="Search vibe, area, place..."
          />
        </label>
      </div>

      <div className="tabs" role="tablist" aria-label="Result type">
        <TabButton active={tab === "all"} count={counts.all} icon={<Sparkles size={16} />} label="全部 All" onClick={() => setTab("all")} />
        <TabButton
          active={tab === "activity"}
          count={counts.activity}
          icon={<Ticket size={16} />}
          label="活動 Activities"
          onClick={() => setTab("activity")}
        />
        <TabButton
          active={tab === "restaurant"}
          count={counts.restaurant}
          icon={<Utensils size={16} />}
          label="餐廳 Restaurants"
          onClick={() => setTab("restaurant")}
        />
      </div>

      <details className="filter-drawer">
        <summary>
          <span>
            <SlidersHorizontal aria-hidden="true" size={16} />
            Filters / 篩選
          </span>
          <strong>{activeFilterCount > 0 ? `${activeFilterCount} active` : "Optional"}</strong>
        </summary>
        <div className="filters" aria-label="Filters">
          <FilterSelect
            label="日期 Date"
            value={filters.day}
            onChange={(value) => setFilters((current) => ({ ...current, day: value }))}
            options={[{ value: "all", label: "All dates" }, ...days.map((day) => ({ value: day.iso, label: day.label }))]}
          />
          <FilterSelect
            label="地區 Area"
            value={filters.area}
            onChange={(value) => setFilters((current) => ({ ...current, area: value }))}
            options={[{ value: "all", label: "All areas" }, ...filterOptions.areas.map((area) => ({ value: area, label: area }))]}
          />
          <FilterSelect
            label="預算 Budget"
            value={filters.priceBand}
            onChange={(value) => setFilters((current) => ({ ...current, priceBand: value }))}
            options={[{ value: "all", label: "All budgets" }, ...filterOptions.priceBands.map((band) => ({ value: band, label: band }))]}
          />
          <FilterSelect
            label="氛圍 Vibe"
            value={filters.vibe}
            onChange={(value) => setFilters((current) => ({ ...current, vibe: value }))}
            options={[{ value: "all", label: "All vibes" }, ...filterOptions.vibes.map((vibe) => ({ value: vibe, label: vibe }))]}
          />
          <FilterSelect
            label="場景 Setting"
            value={filters.indoorOutdoor}
            onChange={(value) => setFilters((current) => ({ ...current, indoorOutdoor: value }))}
            options={[
              { value: "all", label: "Indoor / outdoor" },
              ...filterOptions.indoorOutdoor.map((value) => ({ value, label: settingLabel(value as IndoorOutdoor) }))
            ]}
          />
          <FilterSelect
            label="來源 Source"
            value={filters.source}
            onChange={(value) => setFilters((current) => ({ ...current, source: value }))}
            options={[{ value: "all", label: "All sources" }, ...filterOptions.sources.map((source) => ({ value: source, label: source }))]}
          />
          <button className="clear-button" type="button" onClick={() => setFilters(blankFilters)} disabled={activeFilterCount === 0}>
            <X aria-hidden="true" size={16} />
            Clear
          </button>
        </div>
      </details>
    </section>
  );
}

function ModeSelector({ mode, setMode }: { mode: Mode; setMode: (mode: Mode) => void }) {
  return (
    <div className="mode-compact">
      <div>
        <p className="section-kicker">Priority / 排序模式</p>
        <h2>{modeLabels[mode].zh}</h2>
        <p>{modeLabels[mode].helper}</p>
      </div>
      <div className="segmented" role="group" aria-label="Recommendation mode">
        {(Object.keys(modeLabels) as Mode[]).map((modeOption) => (
          <button
            key={modeOption}
            type="button"
            className={mode === modeOption ? "active" : ""}
            aria-pressed={mode === modeOption}
            onClick={() => setMode(modeOption)}
          >
            <span>{modeLabels[modeOption].zh}</span>
            <small>{modeLabels[modeOption].en}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function TabButton({
  active,
  count,
  icon,
  label,
  onClick
}: {
  active: boolean;
  count: number;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" role="tab" aria-selected={active} className={active ? "active" : ""} onClick={onClick}>
      {icon}
      <span>{label}</span>
      <strong>{count}</strong>
    </button>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="filter-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={`${label}-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function getActiveFilterCount(filters: Filters): number {
  return Object.entries(filters).filter(([key, value]) => (key === "query" ? value.trim() : value !== "all")).length;
}
