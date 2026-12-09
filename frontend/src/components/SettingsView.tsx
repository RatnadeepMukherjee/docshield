import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  Server,
  Wifi,
} from 'lucide-react';
import { checkApiConnection, type ConnectionCheckResult } from '../lib/api';
import { DEFAULT_API_BASE, normalizeApiBase } from '../lib/storage';
import { ACCEPTED_EXTENSIONS } from '../types/scan';

interface SettingsViewProps {
  apiBase: string;
  onSaveApiBase: (nextBase: string) => void;
  onStatusUpdated: (ok: boolean) => void;
}

export function SettingsView({
  apiBase,
  onSaveApiBase,
  onStatusUpdated,
}: SettingsViewProps) {
  const [inputUrl, setInputUrl] = useState(apiBase);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionCheckResult | null>(null);

  useEffect(() => {
    setInputUrl(apiBase);
  }, [apiBase]);

  const validateUrl = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return 'API base URL cannot be empty.';
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'URL must start with http:// or https://.';
      }
      return null;
    } catch {
      return 'Enter a valid URL such as http://127.0.0.1:8000.';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateUrl(inputUrl);
    if (err) {
      setUrlError(err);
      return;
    }
    setUrlError(null);
    const normalized = normalizeApiBase(inputUrl);
    setInputUrl(normalized);
    onSaveApiBase(normalized);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleResetDefault = () => {
    setUrlError(null);
    setTestResult(null);
    setInputUrl(DEFAULT_API_BASE);
    onSaveApiBase(DEFAULT_API_BASE);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleTestConnection = async () => {
    const err = validateUrl(inputUrl);
    if (err) {
      setUrlError(err);
      return;
    }
    setUrlError(null);
    setTesting(true);
    setTestResult(null);

    const target = normalizeApiBase(inputUrl);
    const result = await checkApiConnection(target);
    setTesting(false);
    setTestResult(result);

    if (target === apiBase) {
      onStatusUpdated(result.ok);
    }
  };

  const isDirty = normalizeApiBase(inputUrl) !== apiBase;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Settings
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
          Configure the DocShield scanning backend connection stored in your browser.
        </p>
      </div>

      {/* API Endpoint Card */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2.5">
          <Server className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            API Configuration
          </h3>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="api-base-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              API Base URL
            </label>
            <input
              id="api-base-input"
              type="url"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                setUrlError(null);
                setTestResult(null);
              }}
              placeholder={DEFAULT_API_BASE}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#0B0D10] font-mono text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Defaults to <code className="font-mono">{DEFAULT_API_BASE}</code>. Health checks query{' '}
              <code className="font-mono">{normalizeApiBase(inputUrl) || DEFAULT_API_BASE}/docs</code>.
            </p>
            {urlError && (
              <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                {urlError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{savedNotice ? 'Saved' : isDirty ? 'Save URL' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Testing...</span>
                  </>
                ) : (
                  <>
                    <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Test connection</span>
                  </>
                )}
              </button>
            </div>

            {normalizeApiBase(inputUrl) !== DEFAULT_API_BASE && (
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset default</span>
              </button>
            )}
          </div>

          {/* Connection test feedback */}
          {testResult && (
            <div
              role="status"
              className={`flex items-start gap-2.5 p-3.5 rounded-lg border text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-300'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-0.5">
                <p className="font-medium">
                  {testResult.ok
                    ? `Connection succeeded (HTTP ${testResult.status})`
                    : 'Connection failed'}
                </p>
                <p className="opacity-90 font-mono tabular-nums">
                  {testResult.ok
                    ? `Responded in ${testResult.latencyMs ?? 0} ms`
                    : testResult.error}
                </p>
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Scanner Contract Reference */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Scanner Specification
        </h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <dt className="text-zinc-500 dark:text-zinc-400">Scan endpoint</dt>
            <dd className="font-mono text-zinc-900 dark:text-zinc-200">
              POST /scan (multipart/form-data)
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-zinc-500 dark:text-zinc-400">Health check</dt>
            <dd className="font-mono text-zinc-900 dark:text-zinc-200">GET /docs</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-zinc-500 dark:text-zinc-400">Supported formats</dt>
            <dd className="font-mono text-zinc-900 dark:text-zinc-200">
              {ACCEPTED_EXTENSIONS.join(', ')}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-zinc-500 dark:text-zinc-400">Upload limit</dt>
            <dd className="font-mono tabular-nums text-zinc-900 dark:text-zinc-200">
              5 MB per file
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
