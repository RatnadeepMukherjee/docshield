export type Verdict = 'clean' | 'suspicious' | 'likely_malicious';

export type KnownDetector =
  | 'hidden_text'
  | 'instruction_pattern'
  | 'invisible_chars'
  | 'encoded_payload'
  | 'exfil_link';

export interface ScanFinding {
  detector: string;
  severity: number;
  detail: string;
}

export interface ScanResponse {
  filename: string;
  risk_score: number;
  verdict: Verdict;
  findings: ScanFinding[];
  sanitized_text: string;
}

export interface ScanHistoryEntry extends ScanResponse {
  id: string;
  scannedAt: string;
  fileSizeBytes?: number;
}

export type BatchItemStatus = 'scanning' | 'completed' | 'error';

export interface BatchScanItem {
  localId: string;
  filename: string;
  fileSizeBytes: number;
  status: BatchItemStatus;
  sourceFile?: File;
  result?: ScanHistoryEntry;
  error?: string;
  isNetworkError?: boolean;
}

export type ApiConnectionStatus = 'checking' | 'connected' | 'offline';

export type NavPage = 'scan' | 'history' | 'settings';

export type ThemeMode = 'dark' | 'light';

export const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.html', '.htm', '.pdf', '.docx'] as const;

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const KNOWN_DETECTORS: KnownDetector[] = [
  'hidden_text',
  'instruction_pattern',
  'invisible_chars',
  'encoded_payload',
  'exfil_link',
];

export interface DetectorMeta {
  key: string;
  label: string;
  description: string;
}

const DETECTOR_META_MAP: Record<string, DetectorMeta> = {
  hidden_text: {
    key: 'hidden_text',
    label: 'Hidden Text',
    description: 'Zero-size, white-on-white, off-screen, or CSS-concealed text',
  },
  instruction_pattern: {
    key: 'instruction_pattern',
    label: 'Instruction Pattern',
    description: 'Directives attempting to override system or model instructions',
  },
  invisible_chars: {
    key: 'invisible_chars',
    label: 'Invisible Chars',
    description: 'Zero-width, bidirectional override, or tag Unicode characters',
  },
  encoded_payload: {
    key: 'encoded_payload',
    label: 'Encoded Payload',
    description: 'Base64, hex, or obfuscated instruction payloads',
  },
  exfil_link: {
    key: 'exfil_link',
    label: 'Exfil Link',
    description: 'Suspicious external URLs or markdown image exfiltration hooks',
  },
};

export function getDetectorMeta(detector: string): DetectorMeta {
  if (DETECTOR_META_MAP[detector]) {
    return DETECTOR_META_MAP[detector];
  }
  const formatted = detector
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return {
    key: detector,
    label: formatted || 'Unknown Detector',
    description: 'Custom prompt injection detector signal',
  };
}

export interface VerdictMeta {
  label: string;
  explanation: string;
  tone: 'clean' | 'suspicious' | 'malicious';
}

export function getVerdictMeta(verdict: Verdict, riskScore: number): VerdictMeta {
  switch (verdict) {
    case 'clean':
      return {
        label: 'Clean',
        explanation:
          riskScore === 0
            ? 'No prompt injection patterns or concealed directives were detected.'
            : 'Minor formatting anomalies noted, with no actionable prompt injection threat.',
        tone: 'clean',
      };
    case 'suspicious':
      return {
        label: 'Suspicious',
        explanation:
          'Potential prompt injection signals or obfuscated content were detected and flagged.',
        tone: 'suspicious',
      };
    case 'likely_malicious':
      return {
        label: 'Likely malicious',
        explanation:
          'High-confidence prompt injection directives or exfiltration payloads were detected.',
        tone: 'malicious',
      };
  }
}

export function getRiskTier(riskScore: number): 'low' | 'medium' | 'high' {
  if (riskScore < 25) return 'low';
  if (riskScore < 60) return 'medium';
  return 'high';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
