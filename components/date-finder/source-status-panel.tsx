import { AlertCircle, CheckCircle2, Clock3, ExternalLink } from "lucide-react";
import type { SourceStatus, WeekData } from "../../lib/types";
import type { Language } from "./i18n";
import { localizedSourceMessage, ui } from "./i18n";
import { formatDateTime } from "./utils";

export function SourceStatusPanel({ data, language }: { data: WeekData | undefined; language: Language }) {
  const text = ui[language];
  const statuses = data?.statuses ?? [];
  const okCount = statuses.filter((status) => status.status === "ok").length;
  const issueCount = statuses.length - okCount;

  return (
    <details className="status-strip" aria-label={text.sourceStatus}>
      <summary>
        <div>
          <p className="section-kicker">{text.sources}</p>
          <p>
            {data?.cache.hit ? text.loadedFromCache : text.freshScan} · {text.updated}{" "}
            {data ? formatDateTime(data.cache.refreshedAt, language) : text.loading}
          </p>
        </div>
        <span className="source-summary">
          <CheckCircle2 aria-hidden="true" size={15} />
          {okCount} {text.ok}
          {issueCount > 0 ? ` · ${issueCount} ${text.needsAttention}` : ""}
        </span>
      </summary>
      <div className="source-statuses">
        {statuses.map((status) => (
            <SourceStatusChip key={status.source} status={status} language={language} />
        ))}
      </div>
    </details>
  );
}

function SourceStatusChip({ status, language }: { status: SourceStatus; language: Language }) {
  const text = ui[language];
  const Icon = status.status === "ok" ? CheckCircle2 : status.status === "empty" ? Clock3 : AlertCircle;
  return (
    <a
      className={`status-chip ${status.status}`}
      href={status.url}
      target="_blank"
      rel="noreferrer"
      title={localizedSourceMessage(status, language)}
      aria-label={`${status.source}: ${localizedSourceMessage(status, language)}`}
    >
      <Icon aria-hidden="true" size={14} />
      <span>{status.source}</span>
      <strong>{status.count}</strong>
      {status.freshness ? <em>{text[status.freshness]}</em> : null}
      <ExternalLink aria-hidden="true" size={12} />
    </a>
  );
}
