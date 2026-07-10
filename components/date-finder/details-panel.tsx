import { ExternalLink, Heart, X } from "lucide-react";
import type { DateItem, Mode } from "../../lib/types";
import { settingLabel } from "./utils";

export function DetailsPanel({ item, mode, onClose }: { item: DateItem; mode: Mode; onClose: () => void }) {
  return (
    <div className="panel-backdrop" role="presentation" onMouseDown={onClose}>
      <aside
        className="details-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="details-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="close-button" type="button" onClick={onClose} aria-label="Close details">
          <X aria-hidden="true" size={18} />
        </button>
        <p className="section-kicker">{item.type === "activity" ? "Activity" : "Restaurant"} / Source-backed</p>
        <h2 id="details-title">{item.title}</h2>
        <p>{item.summary}</p>
        <dl>
          <div>
            <dt>Date</dt>
            <dd>{item.dateLabel}</dd>
          </div>
          <div>
            <dt>Area</dt>
            <dd>{item.area}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{item.location ?? "Not listed by parsed source"}</dd>
          </div>
          <div>
            <dt>Mode score</dt>
            <dd>{item.scores[mode]} / 100</dd>
          </div>
        </dl>
        <p className="why large">
          <Heart aria-hidden="true" size={16} />
          {item.whyByMode[mode]}
        </p>
        <div className="score-breakdown" aria-label="Score breakdown">
          <span>Romance {item.scoreBreakdown.romanceFit}</span>
          <span>Logistics {item.scoreBreakdown.logistics}</span>
          <span>Budget {item.scoreBreakdown.budgetFit}</span>
          <span>Source {item.scoreBreakdown.sourceConfidence}</span>
        </div>
        <div className="tag-row">
          {item.vibeTags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
          <span>{item.priceBand}</span>
          <span>{settingLabel(item.indoorOutdoor)}</span>
        </div>
        <div className="details-links">
          <a href={item.detailsUrl ?? item.sourceUrl} target="_blank" rel="noreferrer">
            Open details <ExternalLink aria-hidden="true" size={15} />
          </a>
          {item.sourceTags.map((tag) => (
            <a key={tag.label} href={tag.url} target="_blank" rel="noreferrer">
              Source: {tag.label} <ExternalLink aria-hidden="true" size={15} />
            </a>
          ))}
        </div>
      </aside>
    </div>
  );
}
