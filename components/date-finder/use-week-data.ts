"use client";

import { useEffect, useState } from "react";
import type { Mode, WeekData } from "../../lib/types";

export function useWeekData({
  defaultWeekEnd,
  mode,
  weekStart
}: {
  defaultWeekEnd: string;
  mode: Mode;
  weekStart: string;
}) {
  const [weekEnd, setWeekEnd] = useState(defaultWeekEnd);
  const [data, setData] = useState<WeekData | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;
    // This effect owns the network request status for the selected week/mode.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(undefined);
    fetch(`/api/week?start=${weekStart}&mode=${mode}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`API returned ${response.status}`);
        }
        return (await response.json()) as WeekData;
      })
      .then((payload) => {
        if (cancelled) {
          return;
        }
        setData(payload);
        setWeekEnd(payload.weekEnd);
      })
      .catch((fetchError: unknown) => {
        if (!cancelled) {
          setError(fetchError instanceof Error ? fetchError.message : "Unable to load weekly data");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, weekStart]);

  async function refreshWeek() {
    setRefreshing(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/refresh?start=${weekStart}`, { method: "POST" });
      if (!response.ok) {
        throw new Error(`Refresh returned ${response.status}`);
      }
      const payload = (await response.json()) as WeekData;
      setData(payload);
      setWeekEnd(payload.weekEnd);
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Unable to refresh weekly data");
    } finally {
      setRefreshing(false);
    }
  }

  return {
    data,
    error,
    loading,
    refreshWeek,
    refreshing,
    weekEnd
  };
}
