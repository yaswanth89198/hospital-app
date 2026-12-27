import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, CloudOff, Database, Loader2, RefreshCw } from 'lucide-react';

interface DbStatusPayload {
  provider: string;
  authProvider: string;
  storageProvider: string;
  connectionStatus: 'connected' | 'not_configured' | 'error';
  connectionMessage: string;
  migrationFile: string;
  migrationReady: boolean;
  tablesPrepared: string[];
  freeTierLimits: {
    database: string;
    fileStorage: string;
    authUsers: string;
  };
  setupSteps: string[];
}

export const DatabaseStatusCard: React.FC = () => {
  const [status, setStatus] = useState<DbStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/db/status');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as DbStatusPayload;
      setStatus(data);
    } catch {
      setError('Unable to check backend database status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch('/api/db/test-record', { method: 'POST' });
      const data = await resp.json().catch(() => ({}));
      setTestResult(
        data?.ok
          ? data.message || 'Cloud database endpoint responded.'
          : data?.error || `Connection check failed (HTTP ${resp.status}).`
      );
    } catch {
      setTestResult('Network error while checking cloud database.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#008B89]" />
          <h2 className="text-sm font-bold text-[#152C37]">Cloud Database &amp; Storage Status</h2>
        </div>
        <button
          type="button"
          onClick={() => void loadStatus()}
          className="px-2.5 py-1 rounded-lg bg-[#EAF6FB] text-[#07585E] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#DCF0F2] cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#4C6771]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Checking actual database configuration…</span>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {status && (
        <div className="space-y-3 text-xs">
          <div
            className={`rounded-xl border px-3 py-2.5 flex items-start gap-2 ${
              status.connectionStatus === 'connected'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : status.connectionStatus === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            {status.connectionStatus === 'connected' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            ) : status.connectionStatus === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
            ) : (
              <CloudOff className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            )}
            <div className="space-y-0.5">
              <p className="font-bold">
                {status.connectionStatus === 'connected'
                  ? 'Supabase endpoint reachable'
                  : status.connectionStatus === 'error'
                    ? 'Cloud connection error'
                    : 'Not configured (local browser storage only)'}
              </p>
              <p className="text-[11px] leading-snug">{status.connectionMessage}</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
            <div className="rounded-xl bg-[#F8FCFE] border border-[#E2EFF3] p-2.5">
              <dt className="text-[#5B7580] font-semibold">Database provider</dt>
              <dd className="text-[#0B2336] font-bold mt-0.5">{status.provider}</dd>
            </div>
            <div className="rounded-xl bg-[#F8FCFE] border border-[#E2EFF3] p-2.5">
              <dt className="text-[#5B7580] font-semibold">Auth provider</dt>
              <dd className="text-[#0B2336] font-bold mt-0.5">{status.authProvider}</dd>
            </div>
            <div className="rounded-xl bg-[#F8FCFE] border border-[#E2EFF3] p-2.5">
              <dt className="text-[#5B7580] font-semibold">File storage</dt>
              <dd className="text-[#0B2336] font-bold mt-0.5">{status.storageProvider}</dd>
            </div>
            <div className="rounded-xl bg-[#F8FCFE] border border-[#E2EFF3] p-2.5">
              <dt className="text-[#5B7580] font-semibold">Migration &amp; RLS</dt>
              <dd className="text-[#0B2336] font-bold mt-0.5">
                {status.migrationReady
                  ? `Ready (${status.tablesPrepared.length} tables)`
                  : 'Migration file missing'}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] p-3 space-y-1.5 text-[11px] text-[#35515C]">
            <p className="font-bold text-[#0B2336]">Supabase Free tier limits (development prototype)</p>
            <p>• Database: {status.freeTierLimits.database}</p>
            <p>• Private file storage: {status.freeTierLimits.fileStorage}</p>
            <p>• Authentication: {status.freeTierLimits.authUsers}</p>
          </div>

          <div className="space-y-1 text-[11px] text-[#4C6771]">
            <p className="font-bold text-[#152C37]">Remaining manual setup steps:</p>
            <ol className="list-decimal pl-4 space-y-0.5">
              {status.setupSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleTest()}
              disabled={testing}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#07585E] hover:bg-[#054348] text-white text-[11.5px] font-bold cursor-pointer disabled:opacity-60"
            >
              {testing ? 'Checking…' : 'Test cloud connection'}
            </button>
            {testResult && <span className="text-[11px] text-[#35515C]">{testResult}</span>}
          </div>
        </div>
      )}
    </div>
  );
};
