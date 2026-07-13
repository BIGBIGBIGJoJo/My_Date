import { CalendarDays, Loader2, RefreshCcw } from "lucide-react";
import Image from "next/image";
import type { Language } from "./i18n";
import { ui } from "./i18n";
import { formatRangeLabel } from "./utils";

const HERO_IMAGE_URL =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Skyline_and_Victoria_Harbour_at_night%2C_view_from_Victoria_Peak%2C_Hong_Kong%2C_China_-_%E9%A6%99%E6%B8%AF%EF%BC%8C%E4%B8%AD%E5%9B%BD_%2819863406821%29.jpg/1280px-Skyline_and_Victoria_Harbour_at_night%2C_view_from_Victoria_Peak%2C_Hong_Kong%2C_China_-_%E9%A6%99%E6%B8%AF%EF%BC%8C%E4%B8%AD%E5%9B%BD_%2819863406821%29.jpg";

export function Hero({
  onRefresh,
  refreshing,
  setWeekStart,
  weekEnd,
  weekStart,
  language,
  setLanguage
}: {
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  setWeekStart: (weekStart: string) => void;
  weekEnd: string;
  weekStart: string;
  language: Language;
  setLanguage: (language: Language) => void;
}) {
  const text = ui[language];
  const nextLanguage: Language = language === "en" ? "zh" : "en";
  return (
    <header className="hero">
      <div className="hero-copy">
        <p className="eyebrow">{text.heroEyebrow}</p>
        <h1>{text.heroTitle}</h1>
        <p className="lede">
          {text.heroLede} {formatRangeLabel(weekStart, weekEnd, language)}. {text.heroSourceNote}
        </p>
        <div className="hero-actions" aria-label={text.weeklyControls}>
          <label className="week-control">
            <CalendarDays aria-hidden="true" size={18} />
            <span>{text.week}</span>
            <input type="date" value={weekStart} onChange={(event) => setWeekStart(event.target.value)} />
          </label>
          <button className="icon-button" type="button" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? <Loader2 className="spin" aria-hidden="true" size={17} /> : <RefreshCcw aria-hidden="true" size={17} />}
            <span>{refreshing ? text.refreshing : text.refresh}</span>
          </button>
          <button
            className="language-toggle"
            type="button"
            aria-label={`${text.languageLabel}: ${text.switchLanguage}`}
            onClick={() => setLanguage(nextLanguage)}
          >
            {text.switchLanguage}
          </button>
        </div>
      </div>
      <figure className="hero-photo">
        <Image
          src={HERO_IMAGE_URL}
          alt={text.photoAlt}
          width={720}
          height={520}
          unoptimized
          priority
        />
        <figcaption>{text.photoCredit}</figcaption>
      </figure>
    </header>
  );
}
