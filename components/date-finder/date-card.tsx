import { CalendarDays, CircleDollarSign, Heart, MapPin, Tag, Ticket, Utensils } from "lucide-react";
import type { DateItem, Mode } from "../../lib/types";
import type { Language } from "./i18n";
import { modeName, ui } from "./i18n";
import { settingLabel } from "./utils";

export function DateCard({ item, mode, index, onOpen, language }: { item: DateItem; mode: Mode; index: number; onOpen: () => void; language: Language }) {
  const text = ui[language];
  const icon = item.type === "activity" ? <Ticket aria-hidden="true" size={18} /> : <Utensils aria-hidden="true" size={18} />;
  return (
    <article className="date-card" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <div className="card-topline">
        <span className={`type-chip ${item.type}`}>{icon}{item.type === "activity" ? text.activity : text.restaurant}</span>
        <span className="score">{item.scores[mode]}</span>
      </div>
      <h3>{item.title}</h3>
      <p className="summary">{item.summary}</p>
      <div className="meta-list">
        <span>
          <CalendarDays aria-hidden="true" size={15} />
          {item.dateLabel}
        </span>
        <span>
          <MapPin aria-hidden="true" size={15} />
          {item.location ?? item.area}
        </span>
        <span>
          <CircleDollarSign aria-hidden="true" size={15} />
          {item.priceBand}
        </span>
      </div>
      <div className={`mode-tag ${mode}`} aria-label={`${modeName(mode, language)} ${text.recommendation}`}>
        <Heart aria-hidden="true" size={15} />
        <span>{modeName(mode, language)}</span>
      </div>
      <div className="tag-row">
          {item.vibeTags.slice(0, 3).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
        <span>{settingLabel(item.indoorOutdoor, language)}</span>
      </div>
      <div className="card-footer">
        <div className="sources">
          {item.sourceTags.map((tag) => (
            <a key={`${item.id}-${tag.label}`} href={tag.url} target="_blank" rel="noreferrer">
              <Tag aria-hidden="true" size={13} />
              {tag.label}
            </a>
          ))}
        </div>
        <button type="button" onClick={onOpen}>
          {text.openDetails}
        </button>
      </div>
    </article>
  );
}
