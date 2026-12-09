import {
  ACCEPTED_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  type ScanFinding,
  type ScanResponse,
  type Verdict,
} from '../types/scan';
import { normalizeApiBase } from './storage';

export type ApiErrorCode =
  | 'UNSUPPORTED_TYPE'
  | 'TOO_LARGE'
  | 'UNREADABLE'
  | 'NETWORK'
  | 'SERVER'
  | 'ABORTED';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(code: ApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx === -1) return '';
  return filename.slice(idx).toLowerCase();
}

export function validateFileClient(file: File): string | null {
  const ext = getFileExtension(file.name);
  if (!ACCEPTED_EXTENSIONS.includes(ext as (typeof ACCEPTED_EXTENSIONS)[number])) {
    return `Unsupported file type "${ext || 'unknown'}". Accepted formats: ${ACCEPTED_EXTENSIONS.join(', ')}.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `File is too large (${sizeMb} MB). Maximum allowed file size is 5 MB.`;
  }
  return null;
}

export interface ConnectionCheckResult {
  ok: boolean;
  status?: number;
  latencyMs?: number;
  error?: string;
}

export async function checkApiConnection(
  apiBase: string,
  externalSignal?: AbortSignal
): Promise<ConnectionCheckResult> {
  const base = normalizeApiBase(apiBase);
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 4500);

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  const start = performance.now();
  try {
    const res = await fetch(`${base}/docs`, {
      method: 'GET',
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - start);
    if (res.ok) {
      return { ok: true, status: res.status, latencyMs };
    }
    return {
      ok: false,
      status: res.status,
      latencyMs,
      error: `Server responded with HTTP ${res.status} at ${base}/docs.`,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (externalSignal?.aborted) {
        return { ok: false, error: 'Connection check cancelled.' };
      }
      return {
        ok: false,
        error: `Connection to ${base}/docs timed out after 4.5s.`,
      };
    }
    return {
      ok: false,
      error: `Could not reach ${base}/docs. Verify the server is running and CORS is enabled.`,
    };
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

function normalizeVerdict(raw: unknown, riskScore: number): Verdict {
  if (raw === 'clean' || raw === 'suspicious' || raw === 'likely_malicious') {
    return raw;
  }
  if (riskScore >= 60) return 'likely_malicious';
  if (riskScore >= 25) return 'suspicious';
  return 'clean';
}

function parseFindings(raw: unknown): ScanFinding[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      detector: typeof item.detector === 'string' ? item.detector : 'unknown',
      severity: typeof item.severity === 'number' && Number.isFinite(item.severity) ? item.severity : 0,
      detail: typeof item.detail === 'string' ? item.detail : String(item.detail ?? ''),
    }));
}

async function extractErrorDetail(res: Response): Promise<string | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    try {
      const json = JSON.parse(text) as { detail?: unknown; message?: unknown; error?: unknown };
      if (typeof json.detail === 'string') return json.detail;
      if (typeof json.message === 'string') return json.message;
      if (typeof json.error === 'string') return json.error;
    } catch {
      return text.slice(0, 200);
    }
  } catch {
    return null;
  }
  return null;
}

export async function scanDocument(
  apiBase: string,
  file: File,
  signal?: AbortSignal
): Promise<ScanResponse> {
  const base = normalizeApiBase(apiBase);
  const formData = new FormData();
  formData.append('file', file);

  let res: Response;
  try {
    res = await fetch(`${base}/scan`, {
      method: 'POST',
      body: formData,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('ABORTED', 'Scan was cancelled.');
    }
    throw new ApiError(
      'NETWORK',
      `Unable to connect to DocShield API at ${base}. Check that the backend server is running and CORS allows requests from this origin.`
    );
  }

  if (!res.ok) {
    const detail = await extractErrorDetail(res);

    if (res.status === 400) {
      throw new ApiError(
        'UNSUPPORTED_TYPE',
        detail
          ? `Unsupported file type: ${detail}`
          : 'Unsupported file type. Please upload a .txt, .md, .html, .htm, .pdf, or .docx document.',
        400
      );
    }

    if (res.status === 413) {
      throw new ApiError(
        'TOO_LARGE',
        detail
          ? `File too large: ${detail}`
          : 'File is too large for the server to accept. Maximum supported size is 5 MB.',
        413
      );
    }

    if (res.status === 422) {
      throw new ApiError(
        'UNREADABLE',
        detail
          ? `Document unreadable: ${detail}`
          : 'The document could not be parsed or extracted. It may be corrupted, encrypted, or contain no readable content.',
        422
      );
    }

    throw new ApiError(
      'SERVER',
      detail
        ? `Scan failed (HTTP ${res.status}): ${detail}`
        : `Scan failed with unexpected server error (HTTP ${res.status}).`,
      res.status
    );
  }

  let data: Record<string, unknown>;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new ApiError(
      'SERVER',
      'The server returned an invalid JSON response from /scan.',
      res.status
    );
  }

  const riskScore =
    typeof data.risk_score === 'number' && Number.isFinite(data.risk_score)
      ? Math.max(0, Math.min(100, Math.round(data.risk_score)))
      : 0;

  return {
    filename: typeof data.filename === 'string' && data.filename ? data.filename : file.name,
    risk_score: riskScore,
    verdict: normalizeVerdict(data.verdict, riskScore),
    findings: parseFindings(data.findings),
    sanitized_text: typeof data.sanitized_text === 'string' ? data.sanitized_text : '',
  };
}

export async function downloadSanitized(file: File, apiBase: string) {
  const base = normalizeApiBase(apiBase);
  const fd = new FormData();
  fd.append('file', file);
  const r = await fetch(`${base}/sanitize`, { method: 'POST', body: fd });
  if (!r.ok) throw new Error(`Download failed (${r.status})`);
  const blob = await r.blob();
  const cd = r.headers.get('Content-Disposition') || '';
  const name = /filename="([^"]+)"/.exec(cd)?.[1] ?? 'sanitized';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}
