import { CalendarDays, CircleDollarSign, Heart, MapPin, Tag, Ticket, Utensils } from "lucide-react";
import type { DateItem, Mode } from "../../lib/types";
import { modeLabels } from "./types";
import { settingLabel } from "./utils";

export function DateCard({ item, mode, index, onOpen }: { item: DateItem; mode: Mode; index: number; onOpen: () => void }) {
  const icon = item.type === "activity" ? <Ticket aria-hidden="true" size={18} /> : <Utensils aria-hidden="true" size={18} />;
  return (
    <article className="date-card" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <div className="card-topline">
        <span className={`type-chip ${item.type}`}>{icon}{item.type === "activity" ? "活動" : "餐廳"}</span>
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
      <div className={`mode-tag ${mode}`} aria-label={`${modeLabels[mode].en} recommendation`}>
        <Heart aria-hidden="true" size={15} />
        <span>{modeLabels[mode].en}</span>
      </div>
      <div className="tag-row">
        {item.vibeTags.slice(0, 3).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
        <span>{settingLabel(item.indoorOutdoor)}</span>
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
          Details
        </button>
      </div>
    </article>
  );
}
