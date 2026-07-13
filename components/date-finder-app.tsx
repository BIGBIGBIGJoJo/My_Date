"use client";

import { Info, Loader2, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addDaysIso } from "../lib/date";
import type { DateItem, Mode } from "../lib/types";
import { ControlsPanel } from "./date-finder/controls-panel";
import { DateCard } from "./date-finder/date-card";
import { DetailsPanel } from "./date-finder/details-panel";
import { Hero } from "./date-finder/hero";
import { SourceStatusPanel } from "./date-finder/source-status-panel";
import { blankFilters, type Filters, type Tab } from "./date-finder/types";
import type { Language } from "./date-finder/i18n";
import { modeName, ui } from "./date-finder/i18n";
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
  const [language, setLanguage] = useState<Language>("en");
  const text = ui[language];
  const { data, error, loading, refreshWeek, refreshing, weekEnd } = useWeekData({
    defaultWeekEnd,
    mode,
    weekStart
  });

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-Hant-HK" : "en-HK";
  }, [language]);

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const filterOptions = useMemo(() => buildFilterOptions(items), [items]);
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const iso = addDaysIso(weekStart, index);
        return { iso, label: formatDayLabel(iso, language) };
      }),
    [language, weekStart]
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
        {text.skipToRecommendations}
      </a>
      <div className="shell">
        <Hero
          language={language}
          onRefresh={refreshWeek}
          refreshing={refreshing}
          setLanguage={setLanguage}
          setWeekStart={setWeekStart}
          weekEnd={weekEnd}
          weekStart={weekStart}
        />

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
            language={language}
          />

          <SourceStatusPanel data={data} language={language} />

          {error ? (
            <div className="notice error" role="alert">
              <Info aria-hidden="true" size={18} />
              <span>{text.errorPrefix}: {error}</span>
            </div>
          ) : null}

          <section className="result-header" aria-live="polite">
            <div>
              <p className="section-kicker">{text.recommendations}</p>
              <h2>{loading ? text.loadingPicks : `${visibleItems.length} ${text.listingsFor} ${modeName(mode, language)}`}</h2>
            </div>
            <div className="legend">
              <span>
                <SlidersHorizontal aria-hidden="true" size={15} />
                  {text.scoreLegend}
              </span>
            </div>
          </section>

          {loading ? (
            <div className="loading-state">
              <Loader2 className="spin" aria-hidden="true" size={28} />
              <span>{text.browsingSources}</span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="empty-state">
              <h3>{text.emptyTitle}</h3>
              <p>{text.emptyDescription}</p>
            </div>
          ) : (
            <div className="result-grid">
              {visibleItems.map((item, index) => (
                <DateCard key={item.id} item={item} mode={mode} index={index} language={language} onOpen={() => setSelected(item)} />
              ))}
            </div>
          )}
        </main>
      </div>

      {selected ? <DetailsPanel item={selected} mode={mode} language={language} onClose={() => setSelected(undefined)} /> : null}
    </>
  );
}
