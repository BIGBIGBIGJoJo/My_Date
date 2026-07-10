import { CalendarDays, Loader2, RefreshCcw } from "lucide-react";
import Image from "next/image";
import { formatRangeLabel } from "./utils";

const HERO_IMAGE_URL =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Skyline_and_Victoria_Harbour_at_night%2C_view_from_Victoria_Peak%2C_Hong_Kong%2C_China_-_%E9%A6%99%E6%B8%AF%EF%BC%8C%E4%B8%AD%E5%9B%BD_%2819863406821%29.jpg/1280px-Skyline_and_Victoria_Harbour_at_night%2C_view_from_Victoria_Peak%2C_Hong_Kong%2C_China_-_%E9%A6%99%E6%B8%AF%EF%BC%8C%E4%B8%AD%E5%9B%BD_%2819863406821%29.jpg";

export function Hero({
  onRefresh,
  refreshing,
  setWeekStart,
  weekEnd,
  weekStart
}: {
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  setWeekStart: (weekStart: string) => void;
  weekEnd: string;
  weekStart: string;
}) {
  return (
    <header className="hero">
      <div className="hero-copy">
        <p className="eyebrow">香港情侶週報 / HK Couples Weekly</p>
        <h1>下週約會，一頁揀好。</h1>
        <p className="lede">
          Real-source activities and date-night restaurants for {formatRangeLabel(weekStart, weekEnd)}.
          每張卡都保留來源標籤和原文連結。
        </p>
        <div className="hero-actions" aria-label="Weekly controls">
          <label className="week-control">
            <CalendarDays aria-hidden="true" size={18} />
            <span>Week</span>
            <input type="date" value={weekStart} onChange={(event) => setWeekStart(event.target.value)} />
          </label>
          <button className="icon-button" type="button" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? <Loader2 className="spin" aria-hidden="true" size={17} /> : <RefreshCcw aria-hidden="true" size={17} />}
            <span>Refresh</span>
          </button>
        </div>
      </div>
      <figure className="hero-photo">
        <Image
          src={HERO_IMAGE_URL}
          alt="Victoria Harbour skyline at night from Victoria Peak"
          width={720}
          height={520}
          unoptimized
          priority
        />
        <figcaption>Victoria Peak panorama via Wikimedia Commons</figcaption>
      </figure>
    </header>
  );
}
