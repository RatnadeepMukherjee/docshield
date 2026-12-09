import {
  ArrowRight,
  Check,
  FileText,
  Lock,
  Moon,
  Server,
  Shield,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import {
  ACCEPTED_EXTENSIONS,
  KNOWN_DETECTORS,
  getDetectorMeta,
  type NavPage,
  type ThemeMode,
} from '../types/scan';
import { DetectorIcon } from './DetectorIcon';

interface LandingPageProps {
  onEnterApp: (initialPage?: NavPage) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01.',
    title: 'Upload & Validate',
    body: 'Drop .txt, .md, .html, .htm, .pdf, or .docx files up to 5 MB. Client-side checks verify format and size before any bytes leave your browser.',
  },
  {
    step: '02.',
    title: 'Inspect & Score',
    body: 'Your DocShield API evaluates hidden text, instruction overrides, invisible Unicode, encoded payloads, and exfiltration links into a 0–100 risk score.',
  },
  {
    step: '03.',
    title: 'Sanitize & Export',
    body: 'Inspect grouped findings alongside sanitized text with highlighted [removed ...] redactions, then copy or download clean .txt output for your LLM.',
  },
];

export function LandingPage({ onEnterApp, theme, onToggleTheme }: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 dark:bg-[#0B0D10] dark:text-zinc-100">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/85 dark:bg-[#0B0D10]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-16 px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
          >
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-600 text-white">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>DocShield</span>
          </a>

          {/* Zone 2: Concise nav links */}
          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            <a
              href="#detectors"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Detectors
            </a>
            <a
              href="#workflow"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#formats"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Formats
            </a>
            <a
              href="#api-spec"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              API Spec
            </a>
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onEnterApp('scan')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D10]"
            >
              <span>Open Scanner</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400">
                Pre-LLM Document Security
              </p>

              <h1
                className="font-semibold tracking-tight text-zinc-950 dark:text-white leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Sanitize documents before they reach your LLM
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-xl">
                DocShield inspects untrusted files for hidden prompt injection, invisible Unicode, encoded payloads, and exfiltration links—delivering a transparent risk score and clean text ready for inference.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterApp('scan')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors shadow-xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D10]"
                >
                  <span>Open Scanner</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <a
                  href="#api-spec"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span>Inspect API contract</span>
                </a>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span>6 document formats</span>
                <span aria-hidden="true">·</span>
                <span>5 injection detectors</span>
                <span aria-hidden="true">·</span>
                <span>Direct browser-to-API scanning</span>
              </div>
            </div>

            {/* Right: Clean Architectural Pipeline Schematic */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-6 space-y-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3.5">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Sanitization Pipeline
                  </span>
                  <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    POST /scan
                  </span>
                </div>

                {/* Stage 1: Input */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center shrink-0 mt-0.5">
                    <FileText className="w-4 h-4 text-zinc-600 dark:text-zinc-300" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      01. Untrusted Document Input
                    </p>
                    <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      .txt · .md · .html · .htm · .pdf · .docx (≤ 5 MB)
                    </p>
                  </div>
                </div>

                {/* Stage 2: Detectors */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg border border-indigo-500/30 bg-indigo-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      02. Five-Detector Analysis
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-1.5">
                      {KNOWN_DETECTORS.map((detector) => {
                        const meta = getDetectorMeta(detector);
                        return (
                          <div
                            key={detector}
                            className="flex items-center justify-between text-xs py-1 px-2.5 rounded-md bg-zinc-50 dark:bg-[#0B0D10] border border-zinc-200/80 dark:border-zinc-800"
                          >
                            <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                              <DetectorIcon
                                detector={detector}
                                className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400"
                              />
                              <span>{meta.label}</span>
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                              {detector}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stage 3: Output */}
                <div className="flex items-start gap-3 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="w-8 h-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      03. Verdict & Redacted Text
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Risk gauge (0–100), grouped findings table, and sanitized output with{' '}
                      <code className="font-mono text-amber-700 dark:text-amber-300">[removed ...]</code>{' '}
                      markers.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Detectors (Asymmetric Bento Grid) */}
        <section id="detectors" className="border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-6 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                Detection across five injection vectors
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Attackers hide LLM directives inside formatting layers that human reviewers miss. DocShield surfaces each signal grouped by detector with severity weighting.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              {KNOWN_DETECTORS.map((detector, idx) => {
                const meta = getDetectorMeta(detector);
                // Asymmetric span: first 2 span 3 cols each (2-up), next 3 span 2 cols each (3-up)
                const spanClass = idx < 2 ? 'md:col-span-3' : 'md:col-span-2';
                return (
                  <article
                    key={detector}
                    className={`${spanClass} rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-6 flex flex-col justify-between gap-4`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-indigo-600 dark:text-indigo-400 border border-zinc-200 dark:border-zinc-700/70">
                        <DetectorIcon detector={detector} className="w-4 h-4" />
                      </span>
                      <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
                        {detector}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                        {meta.label}
                      </h3>
                      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {meta.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: How It Works */}
        <section id="workflow" className="border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-6 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                Built for fast document triage
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Inspect files in seconds without leaving your local or self-hosted security perimeter.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-6 space-y-3"
                >
                  <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Formats & API Specification */}
        <section id="formats" className="border-b border-zinc-200 dark:border-zinc-800/80">
          <div
            id="api-spec"
            className="max-w-6xl mx-auto px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-5 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                Zero intermediate storage. Direct to your API.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                DocShield runs entirely in the browser and communicates directly with your FastAPI scanner endpoint. Configure the API base URL in Settings and keep session scan history locally in your browser.
              </p>

              <ul className="space-y-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                  <span>Accepts {ACCEPTED_EXTENSIONS.join(', ')} up to 5 MB</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                  <span>Live /docs availability indicator in the workspace header</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                  <span>Actionable HTTP 400, 413, and 422 error diagnostics</span>
                </li>
              </ul>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onEnterApp('scan')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span>Launch DocShield Scanner</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('settings')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Server className="w-4 h-4" aria-hidden="true" />
                  <span>Configure API URL</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  POST /scan · Response Schema
                </span>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  multipart/form-data
                </span>
              </div>
              <pre className="p-5 font-mono text-xs leading-6 text-zinc-700 dark:text-zinc-300 overflow-x-auto bg-zinc-50/60 dark:bg-[#0B0D10]/70">
{`{
  "filename": string,
  "risk_score": number,        // 0 - 100
  "verdict": "clean" | "suspicious" | "likely_malicious",
  "findings": [
    {
      "detector": string,      // hidden_text, instruction_pattern, ...
      "severity": number,
      "detail": string
    }
  ],
  "sanitized_text": string     // Redactions marked as [removed ...]
}`}
              </pre>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white dark:bg-[#0F1216]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
              <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>DocShield</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Prompt Injection Document Scanner</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => onEnterApp('scan')}
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              Scanner
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('history')}
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              History
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('settings')}
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>Light theme</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                  <span>Dark theme</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
