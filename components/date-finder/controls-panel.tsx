import { ChevronDown, Search, SlidersHorizontal, Sparkles, Ticket, Utensils, X } from "lucide-react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { IndoorOutdoor, Mode } from "../../lib/types";
import type { Language } from "./i18n";
import { modeHelper, modeName, ui } from "./i18n";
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
  tab,
  language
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
  language: Language;
}) {
  const activeFilterCount = getActiveFilterCount(filters);
  const text = ui[language];

  return (
    <section className="control-band" aria-label={text.priority}>
      <div className="control-top">
        <ModeSelector mode={mode} setMode={setMode} language={language} />
        <label className="search-field compact">
          <Search aria-hidden="true" size={17} />
          <span className="sr-only">{text.search}</span>
          <input
            value={filters.query}
            onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
            placeholder={text.searchPlaceholder}
          />
        </label>
      </div>

      <div className="tabs" role="tablist" aria-label={text.resultType}>
        <TabButton active={tab === "all"} count={counts.all} icon={<Sparkles size={16} />} label={text.all} onClick={() => setTab("all")} />
        <TabButton
          active={tab === "activity"}
          count={counts.activity}
          icon={<Ticket size={16} />}
          label={text.activities}
          onClick={() => setTab("activity")}
        />
        <TabButton
          active={tab === "restaurant"}
          count={counts.restaurant}
          icon={<Utensils size={16} />}
          label={text.restaurants}
          onClick={() => setTab("restaurant")}
        />
      </div>

      <details className="filter-drawer">
        <summary>
          <span>
            <SlidersHorizontal aria-hidden="true" size={16} />
            {text.filters}
          </span>
          <span className="filter-summary-status">
            {activeFilterCount > 0 ? <strong>{activeFilterCount} {text.active}</strong> : null}
            <ChevronDown className="filter-chevron" aria-hidden="true" size={18} />
          </span>
        </summary>
        <div className="filters" aria-label={text.filterOptions}>
          <FilterSelect
            label={text.date}
            value={filters.day}
            onChange={(value) => setFilters((current) => ({ ...current, day: value }))}
            options={[{ value: "all", label: text.allDates }, ...days.map((day) => ({ value: day.iso, label: day.label }))]}
          />
          <FilterSelect
            label={text.area}
            value={filters.area}
            onChange={(value) => setFilters((current) => ({ ...current, area: value }))}
            options={[{ value: "all", label: text.allAreas }, ...filterOptions.areas.map((area) => ({ value: area, label: area }))]}
          />
          <FilterSelect
            label={text.budget}
            value={filters.priceBand}
            onChange={(value) => setFilters((current) => ({ ...current, priceBand: value }))}
            options={[{ value: "all", label: text.allBudgets }, ...filterOptions.priceBands.map((band) => ({ value: band, label: band }))]}
          />
          <FilterSelect
            label={text.vibe}
            value={filters.vibe}
            onChange={(value) => setFilters((current) => ({ ...current, vibe: value }))}
            options={[{ value: "all", label: text.allVibes }, ...filterOptions.vibes.map((vibe) => ({ value: vibe, label: vibe }))]}
          />
          <FilterSelect
            label={text.setting}
            value={filters.indoorOutdoor}
            onChange={(value) => setFilters((current) => ({ ...current, indoorOutdoor: value }))}
            options={[
              { value: "all", label: text.indoorOutdoor },
              ...filterOptions.indoorOutdoor.map((value) => ({ value, label: settingLabel(value as IndoorOutdoor, language) }))
            ]}
          />
          <FilterSelect
            label={text.source}
            value={filters.source}
            onChange={(value) => setFilters((current) => ({ ...current, source: value }))}
            options={[{ value: "all", label: text.allSources }, ...filterOptions.sources.map((source) => ({ value: source, label: source }))]}
          />
          <button className="clear-button" type="button" onClick={() => setFilters(blankFilters)} disabled={activeFilterCount === 0}>
            <X aria-hidden="true" size={16} />
            {text.clear}
          </button>
        </div>
      </details>
    </section>
  );
}

function ModeSelector({ mode, setMode, language }: { mode: Mode; setMode: (mode: Mode) => void; language: Language }) {
  const text = ui[language];
  return (
    <div className="mode-compact">
      <div>
        <p className="section-kicker">{text.priority}</p>
        <h2>{modeName(mode, language)}</h2>
        <p>{modeHelper(mode, language)}</p>
      </div>
      <div className="segmented" role="group" aria-label={text.recommendationMode}>
        {(Object.keys(modeLabels) as Mode[]).map((modeOption) => (
          <button
            key={modeOption}
            type="button"
            className={mode === modeOption ? "active" : ""}
            aria-pressed={mode === modeOption}
            onClick={() => setMode(modeOption)}
          >
            <span>{modeName(modeOption, language)}</span>
            <small>{language === "zh" ? modeLabels[modeOption].en : modeLabels[modeOption].zh}</small>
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
