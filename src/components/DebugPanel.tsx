// src/components/DebugPanel.tsx
import { useState } from 'react';
import { Bug, Copy, Check, Download, ExternalLink, Plus } from 'lucide-react';
import { PAYEE_CONFIG } from '../config/payee';
import { isAndroidDevice, isIosDevice } from '../utils/deviceDetect';
import {
  buildAndroidIntentUri,
  buildUniversalUpiUri,
  checkNoteValidity,
  sanitizeAmount,
  SUPPORTED_UPI_APPS,
} from '../utils/upiBuilder';

interface DebugPanelProps {
  amount: string;
  note: string;
}

type TargetVariant = 'universal' | string; // 'universal' or Android package name
type OutcomeStatus = 'works' | 'declined' | 'other';

interface RecordedResult {
  id: number;
  timestamp: string;
  outcome: OutcomeStatus;
  note: string;
  variant: string;
  targetPackage: string;
  uri: string;
}

const PARAM_KEYS = ['pa', 'pn', 'am', 'cu', 'tn', 'tr', 'mc'] as const;

function createRecordedResult(input: Omit<RecordedResult, 'id' | 'timestamp'>): RecordedResult {
  const now = new Date();
  return {
    id: now.getTime(),
    timestamp: now.toISOString(),
    ...input,
  };
}

function createDiagnosticPayload(params: {
  platform: string;
  userAgent: string;
  variant: string;
  targetPackage: string;
  exactUri: string;
  paramMap: Map<string, string>;
  recordedResults: RecordedResult[];
}) {
  const now = new Date();
  return {
    epochMs: now.getTime(),
    timestamp: now.toISOString(),
    platform: params.platform,
    userAgent: params.userAgent,
    variant: params.variant,
    targetPackage: params.targetPackage,
    exactUri: params.exactUri,
    parameters: Object.fromEntries(
      PARAM_KEYS.map((key) => [key, params.paramMap.get(key) ?? null])
    ),
    recordedResults: params.recordedResults,
  };
}

/**
 * Diagnostic panel rendered ONLY when the URL query string includes `?debug=1`.
 * Holds test results strictly in component state (no network calls, no backend).
 */
export const DebugPanel = ({ amount, note }: DebugPanelProps) => {
  const [useAm, setUseAm] = useState(false);
  const [useTn, setUseTn] = useState(false);
  const [target, setTarget] = useState<TargetVariant>('universal');

  const [outcome, setOutcome] = useState<OutcomeStatus>('works');
  const [resultNote, setResultNote] = useState('');
  const [results, setResults] = useState<RecordedResult[]>([]);
  const [copiedReport, setCopiedReport] = useState(false);

  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
  const platformLabel = isAndroidDevice()
    ? 'Android'
    : isIosDevice()
    ? 'iOS'
    : 'Desktop / Other';

  const normalizedAmount = sanitizeAmount(amount) || '10.00';
  const trimmedNote = note.trim();
  const validNote =
    trimmedNote && checkNoteValidity(trimmedNote).valid
      ? trimmedNote
      : PAYEE_CONFIG.defaultNote || 'UPI Payment';

  const buildVariantUri = (variantTarget: TargetVariant): { uri: string; error?: string } => {
    try {
      const opts = {
        amount: useAm ? normalizedAmount : undefined,
        note: useTn ? validNote : undefined,
        includeAmount: useAm,
        includeNote: useTn,
        includeTr: false,
      };

      if (variantTarget === 'universal') {
        return { uri: buildUniversalUpiUri(opts) };
      }
      return { uri: buildAndroidIntentUri(variantTarget, opts) };
    } catch (err) {
      return {
        uri: '',
        error: err instanceof Error ? err.message : 'Failed to build URI',
      };
    }
  };

  const activeBuild = buildVariantUri(target);
  const variantLabel = `${useAm ? 'am' : 'no am'} × ${useTn ? 'tn' : 'no tn'} × ${
    target === 'universal' ? 'universal upi://' : target
  }`;

  const parseQueryMap = (uri: string): Map<string, string> => {
    const map = new Map<string, string>();
    if (!uri) return map;
    const withoutScheme = uri.replace(/^upi:\/\/pay\?/, '').replace(/^intent:\/\/pay\?/, '');
    const queryOnly = withoutScheme.split('#Intent;')[0] || '';
    for (const part of queryOnly.split('&')) {
      if (!part) continue;
      const eqIdx = part.indexOf('=');
      if (eqIdx === -1) continue;
      const key = part.slice(0, eqIdx);
      const val = part.slice(eqIdx + 1);
      map.set(key, decodeURIComponent(val));
    }
    return map;
  };

  const paramMap = parseQueryMap(activeBuild.uri);

  const handleOpenUri = (uri: string) => {
    if (!uri) return;
    window.location.href = uri;
  };

  const handleRecordResult = () => {
    const entry = createRecordedResult({
      outcome,
      note: resultNote.trim(),
      variant: variantLabel,
      targetPackage: target === 'universal' ? 'universal (upi://)' : target,
      uri: activeBuild.uri,
    });
    setResults((prev) => [entry, ...prev]);
    setResultNote('');
  };

  const getDiagnosticPayload = () =>
    createDiagnosticPayload({
      platform: platformLabel,
      userAgent,
      variant: variantLabel,
      targetPackage: target === 'universal' ? 'universal (upi://)' : target,
      exactUri: activeBuild.uri,
      paramMap,
      recordedResults: results,
    });

  const handleCopyReport = async () => {
    const payload = getDiagnosticPayload();
    const lines = [
      '=== UPI Lite Diagnostic Report ===',
      `Timestamp: ${payload.timestamp}`,
      `Platform: ${payload.platform}`,
      `UA: ${payload.userAgent}`,
      `Variant: ${payload.variant}`,
      `Target Package: ${payload.targetPackage}`,
      `Exact URI: ${payload.exactUri}`,
      `Parameters: ${PARAM_KEYS.map((k) => `${k}=${paramMap.has(k) ? paramMap.get(k) : 'ABSENT'}`).join(', ')}`,
    ];

    if (results.length > 0) {
      lines.push('--- Recorded Results ---');
      for (const r of results) {
        lines.push(
          `[${r.timestamp}] ${r.outcome.toUpperCase()} | ${r.variant} | ${r.targetPackage}${
            r.note ? ` | Note: ${r.note}` : ''
          }`
        );
      }
    }

    const reportText = lines.join('\n');
    try {
      await navigator.clipboard.writeText(reportText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = reportText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const handleDownloadJson = () => {
    const payload = getDiagnosticPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `upi-lite-diagnostics-${payload.epochMs}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const targetOptions: { value: TargetVariant; label: string }[] = [
    { value: 'universal', label: 'universal upi://' },
    ...SUPPORTED_UPI_APPS.map((app) => ({
      value: app.androidPackage,
      label: `${app.name} (${app.androidPackage})`,
    })),
  ];

  return (
    <section
      aria-label="Debug diagnostics panel"
      className="w-full max-w-2xl mx-auto mt-6 bg-slate-900/95 border border-amber-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl text-left text-xs space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Bug className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-bold text-amber-200">
            UPI Debug Panel (?debug=1)
          </h2>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono text-[10px]">
          {platformLabel}
        </span>
      </div>

      {/* Platform / UA */}
      <div className="space-y-1">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Platform &amp; User-Agent
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 break-all">
          {userAgent}
        </div>
      </div>

      {/* Live Variant Radio Controls */}
      <div className="space-y-3">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Variant Controls
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Amount radio */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="font-semibold text-slate-300">Amount (`am`)</div>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="debug-am"
                  checked={!useAm}
                  onChange={() => setUseAm(false)}
                  className="accent-amber-400"
                />
                <span>no am</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="debug-am"
                  checked={useAm}
                  onChange={() => setUseAm(true)}
                  className="accent-amber-400"
                />
                <span>am ({normalizedAmount})</span>
              </label>
            </div>
          </div>

          {/* Note radio */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="font-semibold text-slate-300">Note (`tn`)</div>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="debug-tn"
                  checked={!useTn}
                  onChange={() => setUseTn(false)}
                  className="accent-amber-400"
                />
                <span>no tn</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="debug-tn"
                  checked={useTn}
                  onChange={() => setUseTn(true)}
                  className="accent-amber-400"
                />
                <span className="truncate max-w-[140px]">tn ({validNote})</span>
              </label>
            </div>
          </div>
        </div>

        {/* Target scheme / package radios, each with Open button */}
        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="font-semibold text-slate-300">
            Target Scheme / Android Package
          </div>
          <div className="space-y-2">
            {targetOptions.map((opt) => {
              const built = buildVariantUri(opt.value);
              return (
                <div
                  key={opt.value}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/70 border border-slate-800/80"
                >
                  <label className="inline-flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                    <input
                      type="radio"
                      name="debug-target"
                      checked={target === opt.value}
                      onChange={() => setTarget(opt.value)}
                      className="accent-amber-400 shrink-0"
                    />
                    <span className="font-mono text-[11px] text-slate-200 truncate">
                      {opt.label}
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={!built.uri}
                    onClick={() => {
                      setTarget(opt.value);
                      handleOpenUri(built.uri);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold shrink-0 cursor-pointer disabled:opacity-40"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Exact Built URI */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Exact Built URI ({variantLabel})
          </span>
          <button
            type="button"
            disabled={!activeBuild.uri}
            onClick={() => handleOpenUri(activeBuild.uri)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-[11px] font-bold cursor-pointer disabled:opacity-40"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open selected</span>
          </button>
        </div>
        {activeBuild.error ? (
          <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-800 text-red-300 font-mono text-[11px]">
            {activeBuild.error}
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-300 break-all">
            {activeBuild.uri}
          </div>
        )}
      </div>

      {/* Per-Parameter Checklist */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Parameter Checklist
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PARAM_KEYS.map((key) => {
            const present = paramMap.has(key);
            const val = paramMap.get(key);
            return (
              <div
                key={key}
                className={`p-2 rounded-xl border font-mono text-[11px] ${
                  present
                    ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{key}</span>
                  <span className="text-[10px]">{present ? 'PRESENT' : 'ABSENT'}</span>
                </div>
                {present && (
                  <div className="mt-0.5 text-[10px] text-slate-300 truncate" title={val}>
                    {val}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Result Recorder (Component State Only) */}
      <div className="space-y-2.5 pt-2 border-t border-slate-800">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Result Recorder (Session Only)
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {(['works', 'declined', 'other'] as const).map((statusOption) => (
            <label key={statusOption} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="debug-outcome"
                checked={outcome === statusOption}
                onChange={() => setOutcome(statusOption)}
                className="accent-amber-400"
              />
              <span className="capitalize text-slate-200">{statusOption}</span>
            </label>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={resultNote}
            onChange={(e) => setResultNote(e.target.value)}
            placeholder="Optional note (e.g. PhonePe declined: risk on network)"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 outline-none focus:border-amber-500/50"
          />
          <button
            type="button"
            onClick={handleRecordResult}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record result</span>
          </button>
        </div>

        {results.length > 0 && (
          <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
            {results.map((r) => (
              <div
                key={r.id}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[10px] space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      r.outcome === 'works'
                        ? 'text-emerald-400 font-bold'
                        : r.outcome === 'declined'
                        ? 'text-red-400 font-bold'
                        : 'text-amber-300 font-bold'
                    }
                  >
                    {r.outcome.toUpperCase()}
                  </span>
                  <span className="text-slate-500">{r.timestamp}</span>
                </div>
                <div className="text-slate-300 break-all">{r.variant}</div>
                {r.note && <div className="text-slate-400 font-sans">{r.note}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={handleCopyReport}
          className="flex-1 min-w-[160px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {copiedReport ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Report Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>Copy diagnostic report</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleDownloadJson}
          className="flex-1 min-w-[160px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-slate-400" />
          <span>Download results as JSON</span>
        </button>
      </div>
    </section>
  );
};
