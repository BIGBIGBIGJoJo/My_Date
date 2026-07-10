import { DateFinderApp } from "../components/date-finder-app";
import { getNextMondayIso, getWeekWindow } from "../lib/date";

export const dynamic = "force-dynamic";

export default function Home() {
  const weekStart = getNextMondayIso();
  const { weekEnd } = getWeekWindow(weekStart);
  return <DateFinderApp defaultWeekStart={weekStart} defaultWeekEnd={weekEnd} />;
}
