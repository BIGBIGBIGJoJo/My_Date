import { AlertCircle, CheckCircle2, Clock3, ExternalLink } from "lucide-react";
import type { SourceStatus, WeekData } from "../../lib/types";
import { formatDateTime } from "./utils";

export function SourceStatusPanel({ data }: { data: WeekData | undefined }) {
  const statuses = data?.statuses ?? [];
  const okCount = statuses.filter((status) => status.status === "ok").length;
  const issueCount = statuses.length - okCount;

  return (
    <details className="status-strip" aria-label="Source status">
      <summary>
        <div>
          <p className="section-kicker">Sources / 資料來源</p>
          <p>
            {data?.cache.hit ? "Loaded from server cache" : "Fresh public-source scan"} · Updated{" "}
            {data ? formatDateTime(data.cache.refreshedAt) : "loading"}
          </p>
        </div>
        <span className="source-summary">
          <CheckCircle2 aria-hidden="true" size={15} />
          {okCount} ok
          {issueCount > 0 ? ` · ${issueCount} needs attention` : ""}
        </span>
      </summary>
      <div className="source-statuses">
        {statuses.map((status) => (
          <SourceStatusChip key={status.source} status={status} />
        ))}
      </div>
    </details>
  );
}

function SourceStatusChip({ status }: { status: SourceStatus }) {
  const Icon = status.status === "ok" ? CheckCircle2 : status.status === "empty" ? Clock3 : AlertCircle;
  return (
    <a className={`status-chip ${status.status}`} href={status.url} target="_blank" rel="noreferrer" title={status.message ?? status.source}>
      <Icon aria-hidden="true" size={14} />
      <span>{status.source}</span>
      <strong>{status.count}</strong>
      {status.freshness ? <em>{status.freshness}</em> : null}
      <ExternalLink aria-hidden="true" size={12} />
    </a>
  );
}
