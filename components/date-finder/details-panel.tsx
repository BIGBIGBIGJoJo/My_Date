import { ExternalLink, Heart, X } from "lucide-react";
import type { DateItem, Mode } from "../../lib/types";
import type { Language } from "./i18n";
import { localizedWarning, localizedWhy, ui } from "./i18n";
import { settingLabel } from "./utils";

export function DetailsPanel({ item, mode, onClose, language }: { item: DateItem; mode: Mode; onClose: () => void; language: Language }) {
  const text = ui[language];
  return (
    <div className="panel-backdrop" role="presentation" onMouseDown={onClose}>
      <aside
        className="details-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="details-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="close-button" type="button" onClick={onClose} aria-label={text.closeDetails}>
          <X aria-hidden="true" size={18} />
        </button>
        <p className="section-kicker">{item.type === "activity" ? text.activity : text.restaurant} / {text.sourceBacked}</p>
        <h2 id="details-title">{item.title}</h2>
        <p>{item.summary}</p>
        <dl>
          <div>
            <dt>{text.date}</dt>
            <dd>{item.dateLabel}</dd>
          </div>
          <div>
            <dt>{text.area}</dt>
            <dd>{item.area}</dd>
          </div>
          <div>
            <dt>{language === "zh" ? "地點" : "Location"}</dt>
            <dd>{item.location ?? text.locationMissing}</dd>
          </div>
          <div>
            <dt>{text.modeScore}</dt>
            <dd>{item.scores[mode]} / 100</dd>
          </div>
          <div>
            <dt>{text.recommendationQuality}</dt>
            <dd>{item.quality.completeness} / 100</dd>
          </div>
        </dl>
        <p className="why large">
          <Heart aria-hidden="true" size={16} />
          {localizedWhy(item, mode, language)}
        </p>
        {item.quality.warnings.length > 0 ? (
          <p className="quality-note">
            {text.sourceNote}: {item.quality.warnings.map((warning) => localizedWarning(warning, language)).join(" ")}
          </p>
        ) : null}
        <div className="tag-row">
          {item.vibeTags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
          <span>{item.priceBand}</span>
          <span>{settingLabel(item.indoorOutdoor, language)}</span>
        </div>
        <div className="details-links">
          <a href={item.detailsUrl ?? item.sourceUrl} target="_blank" rel="noreferrer">
            {text.openDetails} <ExternalLink aria-hidden="true" size={15} />
          </a>
          {item.sourceTags.map((tag) => (
            <a key={tag.label} href={tag.url} target="_blank" rel="noreferrer">
              {text.sourceLink}: {tag.label} <ExternalLink aria-hidden="true" size={15} />
            </a>
          ))}
        </div>
      </aside>
    </div>
  );
}
