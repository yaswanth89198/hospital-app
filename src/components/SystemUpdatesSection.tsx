import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export type UpdateCheckStatus =
  | 'healthy'
  | 'warning'
  | 'missing_config'
  | 'pending_review'
  | 'failed';

export interface SystemCheckItem {
  id: string;
  label: string;
  status: UpdateCheckStatus;
  summary: string;
  requiresReview: boolean;
  checkedAt: string;
  sourceUrl?: string;
}

export interface SystemUpdateRunRecord {
  id: string;
  trigger: 'scheduled' | 'startup' | 'manual';
  startedAt: string;
  finishedAt: string;
  overallStatus: 'ok' | 'degraded' | 'failed';
  meaningfulChange: boolean;
  changeNote?: string;
  checks: SystemCheckItem[];
}

export interface SystemUpdatesResponse {
  schedulerEnabled: boolean;
  intervalHours: number;
  lastAttemptAt: string | null;
  lastSuccessfulAt: string | null;
  nextScheduledAt: string;
  pendingReviewCount: number;
  isRunning: boolean;
  history: SystemUpdateRunRecord[];
  credentialsPresent?: {
    viteGoogleMapsApiKey: boolean;
    serverGoogleMapsApiKey: boolean;
    geminiApiKey: boolean;
    webPushVapidKeys: boolean;
  };
}

function formatTs(iso: string | null | undefined): string {
  if (!iso) return 'Not yet completed';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unavailable';
  return d.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function statusMeta(status: UpdateCheckStatus): {
  label: string;
  color: string;
  Icon: React.FC<{ className?: string }>;
} {
  switch (status) {
    case 'healthy':
      return { label: 'Healthy', color: 'text-[#07585E]', Icon: CheckCircle2 };
    case 'pending_review':
      return { label: 'Needs clinical review', color: 'text-amber-700', Icon: ShieldAlert };
    case 'missing_config':
      return { label: 'Missing API key', color: 'text-amber-700', Icon: AlertTriangle };
    case 'warning':
      return { label: 'Attention needed', color: 'text-amber-700', Icon: AlertTriangle };
    case 'failed':
    default:
      return { label: 'Check failed', color: 'text-red-700', Icon: XCircle };
  }
}

export const SystemUpdatesSection: React.FC<{
  onNotifyFailure?: (note: string) => void;
}> = ({ onNotifyFailure }) => {
  const [data, setData] = useState<SystemUpdatesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setError(null);
    try {
      const resp = await fetch('/api/system-updates/status');
      if (!resp.ok) throw new Error('Unable to reach System Updates service.');
      const json = (await resp.json()) as SystemUpdatesResponse;
      setData(json);
    } catch {
      setError('Could not load System Updates status from the backend server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleManualRetry = async () => {
    setRetrying(true);
    setError(null);
    try {
      const resp = await fetch('/api/system-updates/run', { method: 'POST' });
      const json = (await resp.json()) as {
        error?: string;
        run?: SystemUpdateRunRecord;
      };
      if (!resp.ok) {
        setError(json.error || 'Could not trigger System Updates right now.');
      } else {
        if (json.run?.overallStatus === 'failed' && json.run.changeNote && onNotifyFailure) {
          onNotifyFailure(json.run.changeNote);
        }
        await loadStatus();
      }
    } catch {
      setError('Network error while running System Updates check.');
    } finally {
      setRetrying(false);
    }
  };

  const latest = data?.history?.[0] ?? null;

  return (
    <div className="space-y-4">
      {/* Overview Card */}
      <section className="rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#008B89] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Daily automated backend scheduler</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#152C37] mt-0.5">System Updates</h2>
            <p className="text-xs text-[#4C6771] mt-1 max-w-2xl leading-relaxed">
              Runs once every {data?.intervalHours ?? 24} hours using lightweight official health and
              metadata checks. Never performs bulk Google Places scraping, never increases paid
              quotas, and flags medical content updates for qualified review before publication.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleManualRetry()}
            disabled={retrying || Boolean(data?.isRunning)}
            className="min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] disabled:bg-slate-300 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${retrying || data?.isRunning ? 'animate-spin' : ''}`} />
            <span>{retrying || data?.isRunning ? 'Checking…' : 'Check Now / Retry'}</span>
          </button>
        </div>

        {/* Timestamps Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#EEF5F8] text-xs">
          <div>
            <div className="text-[#4C6771] font-medium">Last successful check</div>
            <div className="font-bold text-[#152C37] mt-0.5">
              {formatTs(data?.lastSuccessfulAt)}
            </div>
          </div>
          <div>
            <div className="text-[#4C6771] font-medium">Next scheduled check</div>
            <div className="font-bold text-[#152C37] mt-0.5 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#008B89]" />
              <span>{formatTs(data?.nextScheduledAt)}</span>
            </div>
          </div>
          <div>
            <div className="text-[#4C6771] font-medium">Pending qualified reviews</div>
            <div className="font-bold text-[#152C37] mt-0.5">
              {data ? `${data.pendingReviewCount} item${data.pendingReviewCount === 1 ? '' : 's'}` : '—'}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 text-sm text-[#4C6771] flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-[#008B89]" />
          <span>Loading live backend update status…</span>
        </div>
      )}

      {/* Latest Check Breakdown */}
      {latest && (
        <section className="rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-[#EEF5F8] flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#152C37]">Latest Check Results</h3>
            <span className="text-xs text-[#4C6771]">
              {latest.trigger} · {formatTs(latest.finishedAt)}
            </span>
          </div>
          <div className="divide-y divide-[#EEF5F8]">
            {latest.checks.map((item) => {
              const meta = statusMeta(item.status);
              const Icon = meta.Icon;
              return (
                <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-bold text-[#152C37]">{item.label}</span>
                      <span className="text-xs text-[#94A8B2]" aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{meta.label}</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#4C6771] leading-relaxed">{item.summary}</p>
                    {item.requiresReview && (
                      <p className="text-[11px] font-semibold text-amber-800">
                        Held for qualified clinical / technical review before publication.
                      </p>
                    )}
                  </div>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-xs font-semibold text-[#008B89] inline-flex items-center gap-1 hover:underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Update History */}
      <section className="rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-[#EEF5F8]">
          <h3 className="text-sm font-bold text-[#152C37]">Update History</h3>
        </div>
        {!data || data.history.length === 0 ? (
          <div className="p-4 text-xs text-[#4C6771]">
            No completed check runs recorded yet. Tap <strong>Check Now / Retry</strong> to run
            the first check now.
          </div>
        ) : (
          <ul className="divide-y divide-[#EEF5F8] max-h-72 overflow-y-auto">
            {data.history.map((run) => (
              <li
                key={run.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#152C37]">
                    {run.overallStatus === 'ok'
                      ? 'All checks healthy'
                      : run.overallStatus === 'degraded'
                      ? 'Completed with warnings / config items'
                      : 'Check failed'}
                    <span className="font-normal text-[#4C6771]"> · {run.trigger}</span>
                  </div>
                  {run.changeNote && (
                    <p className="text-[11px] text-[#4C6771] mt-0.5">{run.changeNote}</p>
                  )}
                </div>
                <span className="text-[11px] text-[#4C6771] tabular-nums shrink-0">
                  {formatTs(run.finishedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
