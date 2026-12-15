// src/components/LabPanel.tsx
import { useState } from 'react';
import { FlaskConical, Copy, Check, Download, ExternalLink } from 'lucide-react';
import { PAYEE_CONFIG } from '../config/payee';
import { isAndroidDevice, isIosDevice } from '../utils/deviceDetect';
import {
  buildAppTargetedUri,
  buildUpiUri,
  checkNoteValidity,
  parseRawUpiPayload,
  sanitizeAmount,
  UPI_VARIANTS,
  VARIANT_IDS,
} from '../utils/upiBuilder';
import type { TargetPlatform, VariantId } from '../types/payment';

interface LabPanelProps {
  amount: string;
  note: string;
  activeVariant: VariantId;
}

type OutcomeStatus = 'works' | 'declined' | 'other';

interface RowRecord {
  status: OutcomeStatus | null;
  note: string;
  lastTargetPackage?: string;
  updatedAt?: string;
}

interface PayloadDiff {
  added: string[];
  removed: string[];
  changed: string[];
}

const BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

function computeOfficialDiff(variantUri: string, officialPayload?: string): PayloadDiff {
  if (!officialPayload || !variantUri) {
    return { added: [], removed: [], changed: [] };
  }

  const baseEntries = parseRawUpiPayload(officialPayload);
  const testEntries = parseRawUpiPayload(variantUri);
  const baseMap = new Map(baseEntries.map((e) => [e.key, e.rawValue]));
  const testMap = new Map(testEntries.map((e) => [e.key, e.rawValue]));

  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];

  for (const [k, v] of testMap.entries()) {
    if (!baseMap.has(k)) {
      added.push(`${k}=${v}`);
    } else if (baseMap.get(k) !== v) {
      changed.push(`${k}: ${baseMap.get(k)} → ${v}`);
    }
  }

  for (const [k] of baseMap.entries()) {
    if (!testMap.has(k)) {
      removed.push(k);
    }
  }

  return { added, removed, changed };
}

function createInitialRecords(): Record<VariantId, RowRecord> {
  return {
    V0: { status: null, note: '' },
    V1: { status: null, note: '' },
    V2: { status: null, note: '' },
    V3: { status: null, note: '' },
    V4: { status: null, note: '' },
    V5: { status: null, note: '' },
  };
}

function buildExportTimestamp() {
  const now = new Date();
  return { epochMs: now.getTime(), iso: now.toISOString() };
}

/**
 * On-device Variant Lab rendered ONLY when the URL includes ?debug=1 or ?lab=1.
 * Compares V0–V5 against the official QR payload and stores test outcomes in component state only.
 */
export const LabPanel = ({ amount, note, activeVariant }: LabPanelProps) => {
  const [records, setRecords] = useState<Record<VariantId, RowRecord>>(createInitialRecords);
  const [lastOpened, setLastOpened] = useState<{
    variant: VariantId;
    uri: string;
    targetPackage: string;
  } | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
  const isIos = isIosDevice();
  const isAndroid = isAndroidDevice();
  const platformLabel = isAndroid ? 'Android' : isIos ? 'iOS' : 'Desktop / Other';
  const appTargetPlatform: TargetPlatform = isIos ? 'ios' : 'android';

  const normalizedAmount = sanitizeAmount(amount) || '10.00';
  const trimmedNote = note.trim();
  const effectiveNote =
    trimmedNote && checkNoteValidity(trimmedNote).valid
      ? trimmedNote
      : PAYEE_CONFIG.defaultNote || 'UPI Payment';

  const variantRows = VARIANT_IDS.map((id) => {
    const meta = UPI_VARIANTS[id];
    let uri = '';
    let error: string | undefined;
    try {
      uri = buildUpiUri(id, {
        amount: normalizedAmount,
        note: effectiveNote,
      });
    } catch (err) {
      error = err instanceof Error ? err.message : 'Unable to build URI';
    }
    const diff = computeOfficialDiff(uri, PAYEE_CONFIG.qrPayload);
    return { id, meta, uri, error, diff };
  });

  const handleOpen = (variantId: VariantId, uri: string, targetPackage: string) => {
    if (!uri) return;
    setLastOpened({ variant: variantId, uri, targetPackage });
    setRecords((prev) => ({
      ...prev,
      [variantId]: {
        ...prev[variantId],
        lastTargetPackage: targetPackage,
      },
    }));
    window.location.href = uri;
  };

  const updateRowOutcome = (variantId: VariantId, status: OutcomeStatus) => {
    const ts = buildExportTimestamp().iso;
    setRecords((prev) => ({
      ...prev,
      [variantId]: {
        ...prev[variantId],
        status,
        updatedAt: ts,
      },
    }));
  };

  const updateRowNote = (variantId: VariantId, rowNote: string) => {
    setRecords((prev) => ({
      ...prev,
      [variantId]: {
        ...prev[variantId],
        note: rowNote,
      },
    }));
  };

  const buildReportData = () => {
    const ts = buildExportTimestamp();
    const defaultRow = variantRows.find((r) => r.id === activeVariant) ?? variantRows[1];
    return {
      epochMs: ts.epochMs,
      timestamp: ts.iso,
      buildId: BUILD_ID,
      platform: platformLabel,
      userAgent,
      amount: normalizedAmount,
      activeVariant: lastOpened?.variant ?? activeVariant,
      activeUri: lastOpened?.uri ?? defaultRow.uri,
      targetPackage: lastOpened?.targetPackage ?? 'universal (upi://)',
      officialQrPayload: PAYEE_CONFIG.qrPayload ?? null,
      variants: variantRows.map((row) => ({
        id: row.id,
        name: row.meta.name,
        uri: row.uri,
        diff: row.diff,
        outcome: records[row.id].status,
        note: records[row.id].note,
        lastTargetPackage: records[row.id].lastTargetPackage ?? null,
        updatedAt: records[row.id].updatedAt ?? null,
      })),
    };
  };

  const handleCopyReport = async () => {
    const data = buildReportData();
    const lines = [
      '=== UPI Lite Variant Lab Report ===',
      `Timestamp: ${data.timestamp}`,
      `Build ID: ${data.buildId}`,
      `Platform: ${data.platform}`,
      `UA: ${data.userAgent}`,
      `Variant: ${data.activeVariant}`,
      `Target Package: ${data.targetPackage}`,
      `URI: ${data.activeUri}`,
      '--- Per-Variant Results ---',
      ...data.variants.map(
        (v) =>
          `${v.id} (${v.name}): ${v.outcome ? v.outcome.toUpperCase() : 'NOT TESTED'}${
            v.note ? ` | Note: ${v.note}` : ''
          } | URI: ${v.uri}`
      ),
    ];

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
    const data = buildReportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `upi-lite-lab-${data.epochMs}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Variant Lab panel"
      className="w-full max-w-3xl mx-auto mt-6 bg-slate-900/95 border border-amber-500/40 rounded-3xl p-4 sm:p-6 shadow-2xl text-left text-xs space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-sm font-bold text-amber-200">
            Variant Lab (?debug=1 / ?lab=1)
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[10px]">
            ₹{normalizedAmount}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono text-[10px]">
            {platformLabel}
          </span>
        </div>
      </div>

      {/* UA & Official Payload Reference */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Official QR Payload (Baseline V0)
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 break-all">
          {PAYEE_CONFIG.qrPayload || 'Not configured'}
        </div>
        <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800 font-mono text-[10px] text-slate-400 break-all">
          UA: {userAgent}
        </div>
      </div>

      {/* Variants V0–V5 */}
      <div className="space-y-3">
        {variantRows.map(({ id, meta, uri, error, diff }) => {
          const rec = records[id];
          const isCurrentDefault = id === activeVariant;
          const hasDiff = diff.added.length > 0 || diff.removed.length > 0 || diff.changed.length > 0;

          const gpayUri = buildAppTargetedUri('gpay', appTargetPlatform, id, {
            amount: normalizedAmount,
            note: effectiveNote,
          });
          const phonepeUri = buildAppTargetedUri('phonepe', appTargetPlatform, id, {
            amount: normalizedAmount,
            note: effectiveNote,
          });

          return (
            <div
              key={id}
              className={`rounded-2xl p-3.5 sm:p-4 border space-y-3 ${
                isCurrentDefault
                  ? 'bg-slate-950/90 border-emerald-500/50'
                  : 'bg-slate-950/70 border-slate-800'
              }`}
            >
              {/* Row Title */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 font-mono font-bold text-white">
                    {id}
                  </span>
                  <span className="font-semibold text-slate-100">{meta.name}</span>
                  {isCurrentDefault && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                      Active
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">{meta.description}</span>
              </div>

              {/* Exact URI */}
              {error ? (
                <div className="p-2 rounded-xl bg-red-950/40 border border-red-800 text-red-300 font-mono text-[11px]">
                  {error}
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-emerald-300 break-all">
                  {uri}
                </div>
              )}

              {/* Diff against official payload */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <span className="text-slate-400 font-sans font-semibold">Diff vs official:</span>
                {!hasDiff && (
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Exact match (no changes)
                  </span>
                )}
                {diff.added.map((item) => (
                  <span
                    key={`add-${item}`}
                    className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 break-all"
                  >
                    + {item}
                  </span>
                ))}
                {diff.removed.map((item) => (
                  <span
                    key={`rem-${item}`}
                    className="px-2 py-0.5 rounded bg-red-950/60 border border-red-700/50 text-red-300"
                  >
                    - {item}
                  </span>
                ))}
                {diff.changed.map((item) => (
                  <span
                    key={`chg-${item}`}
                    className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/50 text-amber-300 break-all"
                  >
                    ~ {item}
                  </span>
                ))}
              </div>

              {/* Open Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!uri}
                  onClick={() => handleOpen(id, uri, 'universal (upi://)')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-semibold text-[11px] cursor-pointer disabled:opacity-40"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open (system chooser)</span>
                </button>
                <button
                  type="button"
                  disabled={!gpayUri}
                  onClick={() =>
                    handleOpen(
                      id,
                      gpayUri,
                      isIos ? 'gpay://upi/pay (iOS best-effort)' : 'com.google.android.apps.nbu.paisa.user'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-40"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open in Google Pay{isIos ? ' (iOS)' : ''}</span>
                </button>
                <button
                  type="button"
                  disabled={!phonepeUri}
                  onClick={() =>
                    handleOpen(
                      id,
                      phonepeUri,
                      isIos ? 'phonepe://pay (iOS best-effort)' : 'com.phonepe.app'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-40"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open in PhonePe{isIos ? ' (iOS)' : ''}</span>
                </button>
              </div>

              {/* Per-Row Result Recorder (component state only) */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-1.5 shrink-0">
                  {(['works', 'declined', 'other'] as const).map((statusOption) => {
                    const selected = rec.status === statusOption;
                    return (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => updateRowOutcome(id, statusOption)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer transition-colors ${
                          selected
                            ? statusOption === 'works'
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : statusOption === 'declined'
                              ? 'bg-red-500/20 border-red-500/50 text-red-300'
                              : 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {statusOption}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={rec.note}
                  onChange={(e) => updateRowNote(id, e.target.value)}
                  placeholder={`Note for ${id} (e.g. GPay limit error at ₹10)`}
                  className="flex-1 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-[11px] text-slate-100 placeholder:text-slate-600 outline-none focus:border-amber-500/50"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Export Controls */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={() => void handleCopyReport()}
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

      {/* Build ID Footer */}
      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <span>Build ID: {BUILD_ID}</span>
        <span>Active Variant: {activeVariant}</span>
      </div>
    </section>
  );
};
