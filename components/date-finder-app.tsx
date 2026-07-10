"use client";

import { Info, Loader2, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { addDaysIso } from "../lib/date";
import type { DateItem, Mode } from "../lib/types";
import { ControlsPanel } from "./date-finder/controls-panel";
import { DateCard } from "./date-finder/date-card";
import { DetailsPanel } from "./date-finder/details-panel";
import { Hero } from "./date-finder/hero";
import { SourceStatusPanel } from "./date-finder/source-status-panel";
import { blankFilters, modeLabels, type Filters, type Tab } from "./date-finder/types";
import { useWeekData } from "./date-finder/use-week-data";
import { buildFilterOptions, formatDayLabel, itemOverlapsDay } from "./date-finder/utils";

export function DateFinderApp({
  defaultWeekStart,
  defaultWeekEnd
}: {
  defaultWeekStart: string;
  defaultWeekEnd: string;
}) {
  const [mode, setMode] = useState<Mode>("balanced");
  const [tab, setTab] = useState<Tab>("all");
  const [weekStart, setWeekStartState] = useState(defaultWeekStart);
  const [filters, setFilters] = useState<Filters>(blankFilters);
  const [selected, setSelected] = useState<DateItem | undefined>();
  const { data, error, loading, refreshWeek, refreshing, weekEnd } = useWeekData({
    defaultWeekEnd,
    mode,
    weekStart
  });

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const filterOptions = useMemo(() => buildFilterOptions(items), [items]);
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const iso = addDaysIso(weekStart, index);
        return { iso, label: formatDayLabel(iso) };
      }),
    [weekStart]
  );

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (tab !== "all" && item.type !== tab) return false;
      if (filters.day !== "all" && !itemOverlapsDay(item, filters.day)) return false;
      if (filters.area !== "all" && item.area !== filters.area) return false;
      if (filters.priceBand !== "all" && item.priceBand !== filters.priceBand) return false;
      if (filters.vibe !== "all" && !item.vibeTags.includes(filters.vibe)) return false;
      if (filters.indoorOutdoor !== "all" && item.indoorOutdoor !== filters.indoorOutdoor) return false;
      if (filters.source !== "all" && !item.sourceTags.some((tag) => tag.label === filters.source)) return false;
      if (filters.query.trim()) {
        const query = filters.query.trim().toLowerCase();
        const haystack = `${item.title} ${item.summary} ${item.area} ${item.location ?? ""} ${item.vibeTags.join(" ")}`
          .toLowerCase()
          .replace(/\s+/g, " ");
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [filters, items, tab]);

  const counts = useMemo(
    () => ({
      all: items.length,
      activity: items.filter((item) => item.type === "activity").length,
      restaurant: items.filter((item) => item.type === "restaurant").length
    }),
    [items]
  );

  function setWeekStart(value: string) {
    setWeekStartState(value);
    setFilters((current) => ({ ...current, day: "all" }));
  }

  return (
    <>
      <a className="skip-link" href="#results">
        Skip to recommendations
      </a>
      <div className="shell">
        <Hero onRefresh={refreshWeek} refreshing={refreshing} setWeekStart={setWeekStart} weekEnd={weekEnd} weekStart={weekStart} />

        <main id="results" className="workspace">
          <ControlsPanel
            counts={counts}
            days={days}
            filterOptions={filterOptions}
            filters={filters}
            mode={mode}
            setFilters={setFilters}
            setMode={setMode}
            setTab={setTab}
            tab={tab}
          />

          <SourceStatusPanel data={data} />

          {error ? (
            <div className="notice error" role="alert">
              <Info aria-hidden="true" size={18} />
              <span>{error}</span>
            </div>
          ) : null}

          <section className="result-header" aria-live="polite">
            <div>
              <p className="section-kicker">Recommendations / 推介</p>
              <h2>{loading ? "Loading real-source picks..." : `${visibleItems.length} listings for ${modeLabels[mode].en}`}</h2>
            </div>
            <div className="legend">
              <span>
                <SlidersHorizontal aria-hidden="true" size={15} />
                Score shown is mode-specific
              </span>
            </div>
          </section>

          {loading ? (
            <div className="loading-state">
              <Loader2 className="spin" aria-hidden="true" size={28} />
              <span>Browsing trusted HK sources...</span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="empty-state">
              <h3>沒有符合條件的結果 / No matching listings</h3>
              <p>Try clearing filters, switching mode, or refreshing the week. Empty sources are reported above instead of guessed.</p>
            </div>
          ) : (
            <div className="result-grid">
              {visibleItems.map((item, index) => (
                <DateCard key={item.id} item={item} mode={mode} index={index} onOpen={() => setSelected(item)} />
              ))}
            </div>
          )}
        </main>
      </div>

      {selected ? <DetailsPanel item={selected} mode={mode} onClose={() => setSelected(undefined)} /> : null}
    </>
  );
}
