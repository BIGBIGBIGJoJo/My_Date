const HK_TIME_ZONE = "Asia/Hong_Kong";

const monthIndex: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12
};

export function isoDateInHongKong(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: HK_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function dayOfWeekIso(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function getNextMondayIso(base = new Date()): string {
  const todayIso = isoDateInHongKong(base);
  const day = dayOfWeekIso(todayIso);
  const daysUntilMonday = day === 1 ? 7 : (8 - day) % 7 || 7;
  return addDaysIso(todayIso, daysUntilMonday);
}

export function getWeekWindow(startIso = getNextMondayIso()): {
  weekStart: string;
  weekEnd: string;
} {
  return {
    weekStart: startIso,
    weekEnd: addDaysIso(startIso, 6)
  };
}

export function overlapsWeek(
  startDate: string | undefined,
  endDate: string | undefined,
  weekStart: string,
  weekEnd: string
): boolean {
  if (!startDate && !endDate) {
    return true;
  }
  const start = startDate ?? endDate;
  const end = endDate ?? startDate;
  if (!start || !end) {
    return true;
  }
  return start <= weekEnd && end >= weekStart;
}

export function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function parseActivityDateRange(
  text: string,
  defaultYear = new Date().getFullYear()
): { startDate?: string; endDate?: string } {
  const normalized = text
    .replace(/\u00a0/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  const numeric = normalized.match(
    /(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4}))?/
  );
  if (numeric) {
    const startDate = toIso(Number(numeric[3]), Number(numeric[2]), Number(numeric[1]));
    const endDate = numeric[4]
      ? toIso(Number(numeric[6]), Number(numeric[5]), Number(numeric[4]))
      : startDate;
    return { startDate, endDate };
  }

  const fullDateRange = normalized.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})\s*(?:to|-)\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)?\s*(\d{4})?/
  );
  if (fullDateRange) {
    const startMonth = monthIndex[fullDateRange[2].toLowerCase()];
    const endMonth = monthIndex[(fullDateRange[5] ?? fullDateRange[2]).toLowerCase()];
    const endYear = Number(fullDateRange[6] ?? fullDateRange[3]);
    if (startMonth && endMonth) {
      return {
        startDate: toIso(Number(fullDateRange[3]), startMonth, Number(fullDateRange[1])),
        endDate: toIso(endYear, endMonth, Number(fullDateRange[4]))
      };
    }
  }

  const dayMonthRange = normalized.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|-)\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})/
  );
  if (dayMonthRange) {
    const month = monthIndex[dayMonthRange[3].toLowerCase()];
    if (month) {
      return {
        startDate: toIso(Number(dayMonthRange[4]), month, Number(dayMonthRange[1])),
        endDate: toIso(Number(dayMonthRange[4]), month, Number(dayMonthRange[2]))
      };
    }
  }

  const crossMonthRange = normalized.match(
    /(\d{1,2})\s+([A-Za-z]+)\s*(?:to|-)\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/
  );
  if (crossMonthRange) {
    const startMonth = monthIndex[crossMonthRange[2].toLowerCase()];
    const endMonth = monthIndex[crossMonthRange[4].toLowerCase()];
    if (startMonth && endMonth) {
      return {
        startDate: toIso(Number(crossMonthRange[5]), startMonth, Number(crossMonthRange[1])),
        endDate: toIso(Number(crossMonthRange[5]), endMonth, Number(crossMonthRange[3]))
      };
    }
  }

  const monthRange = normalized.match(/([A-Za-z]+)\s*(?:to|-)\s*([A-Za-z]+)\s+(\d{4})/);
  if (monthRange) {
    const startMonth = monthIndex[monthRange[1].toLowerCase()];
    const endMonth = monthIndex[monthRange[2].toLowerCase()];
    if (startMonth && endMonth) {
      return {
        startDate: toIso(Number(monthRange[3]), startMonth, 1),
        endDate: lastDayOfMonthIso(Number(monthRange[3]), endMonth)
      };
    }
  }

  const singleDayMonth = normalized.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})/);
  if (singleDayMonth) {
    const month = monthIndex[singleDayMonth[2].toLowerCase()];
    if (month) {
      const date = toIso(Number(singleDayMonth[3]), month, Number(singleDayMonth[1]));
      return { startDate: date, endDate: date };
    }
  }

  const monthOnly = normalized.match(/\b([A-Za-z]+)\s+(\d{4})\b/);
  if (monthOnly) {
    const month = monthIndex[monthOnly[1].toLowerCase()];
    if (month) {
      return {
        startDate: toIso(Number(monthOnly[2]), month, 1),
        endDate: lastDayOfMonthIso(Number(monthOnly[2]), month)
      };
    }
  }

  const shortDayMonth = normalized.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/);
  if (shortDayMonth) {
    const year = shortDayMonth[3] ? Number(shortDayMonth[3]) : defaultYear;
    const date = toIso(year, Number(shortDayMonth[2]), Number(shortDayMonth[1]));
    return { startDate: date, endDate: date };
  }

  return {};
}

export function formatRangeLabel(startDate?: string, endDate?: string, raw?: string): string {
  if (!startDate && !endDate) {
    return raw?.trim() || "Weekly pick";
  }
  if (startDate && endDate && startDate !== endDate) {
    return `${formatShortDate(startDate)} - ${formatShortDate(endDate)}`;
  }
  return formatShortDate(startDate ?? endDate ?? "");
}

function toIso(year: number, month: number, day: number): string {
  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day
    .toString()
    .padStart(2, "0")}`;
}

function lastDayOfMonthIso(year: number, month: number): string {
  const date = new Date(Date.UTC(year, month, 0));
  return toIso(year, month, date.getUTCDate());
}

function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-HK", {
    timeZone: "UTC",
    month: "short",
    day: "numeric"
  }).format(date);
}
