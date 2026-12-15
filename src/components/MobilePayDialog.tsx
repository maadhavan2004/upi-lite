// src/components/MobilePayDialog.tsx
import { useState } from 'react';
import {
  ArrowRight,
  Smartphone,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Download,
  QrCode,
  SlidersHorizontal,
} from 'lucide-react';
import { AmountInput } from './AmountInput';
import { PayeeHeader } from './PayeeHeader';
import { PaymentOutcomeFeedback } from './PaymentOutcomeFeedback';
import { PAYEE_CONFIG } from '../config/payee';
import { isIosDevice } from '../utils/deviceDetect';
import {
  buildUniversalUpiUri,
  buildAppTargetedUri,
  checkNoteValidity,
  sanitizeAmount,
  SUPPORTED_UPI_APPS,
} from '../utils/upiBuilder';
import { GooglePayIcon, PhonePeIcon, PaytmIcon, BhimIcon } from './UpiBrandIcons';
import type { UpiAppId } from '../types/payment';

interface MobilePayDialogProps {
  amount: string;
  setAmount: (val: string) => void;
  note: string;
  setNote: (val: string) => void;
  includeAmount: boolean;
  setIncludeAmount: (val: boolean) => void;
}

export const MobilePayDialog = ({
  amount,
  setAmount,
  note,
  setNote,
  includeAmount,
  setIncludeAmount,
}: MobilePayDialogProps) => {
  const [hasAttemptedPayment, setHasAttemptedPayment] = useState(false);
  const [openedViaIntent, setOpenedViaIntent] = useState(false);
  const [showPrefillSection, setShowPrefillSection] = useState(false);
  const [showDirectApps, setShowDirectApps] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [qrSectionExpanded, setQrSectionExpanded] = useState(false);
  const [uriError, setUriError] = useState<string | null>(null);

  const isIos = isIosDevice();
  const normalizedAmount = sanitizeAmount(amount);
  const hasValidAmount = Boolean(normalizedAmount);
  const trimmedNote = note.trim();
  const noteValidity = checkNoteValidity(trimmedNote);

  const staticQrSrc = PAYEE_CONFIG.profileImage || '/payee-qr-reference.jpg';
  const safePayeeFilename =
    PAYEE_CONFIG.payeeName.trim().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'payee';

  const getUriOptions = () => ({
    amount: normalizedAmount || undefined,
    note: trimmedNote || undefined,
    includeAmount,
    includeNote: Boolean(trimmedNote && noteValidity.valid),
    includeTr: false,
  });

  const handleCopyText = async (value: string, onSuccess: () => void) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    onSuccess();
  };

  const handleCopyAmount = () => {
    if (!normalizedAmount) return;
    void handleCopyText(normalizedAmount, () => {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    });
  };

  const handleOpenUniversalApp = () => {
    setUriError(null);
    if (includeAmount && amount.trim() !== '' && !hasValidAmount) {
      setUriError('Enter a valid amount (₹0.01 – ₹1,00,000) to pre-fill.');
      return;
    }

    try {
      const uri = buildUniversalUpiUri(getUriOptions());
      setOpenedViaIntent(true);
      setHasAttemptedPayment(true);
      window.location.href = uri;
    } catch (err) {
      setUriError(err instanceof Error ? err.message : 'Unable to build UPI link.');
    }
  };

  const handleSpecificAppPay = (appId: UpiAppId) => {
    setUriError(null);
    if (includeAmount && amount.trim() !== '' && !hasValidAmount) {
      setUriError('Enter a valid amount (₹0.01 – ₹1,00,000) to pre-fill.');
      return;
    }

    try {
      const platform = isIos ? 'ios' : 'android';
      const uri = buildAppTargetedUri(appId, platform, getUriOptions());
      setOpenedViaIntent(true);
      setHasAttemptedPayment(true);
      window.location.href = uri;
    } catch (err) {
      setUriError(err instanceof Error ? err.message : 'Unable to build UPI link.');
    }
  };

  const handleCopyUpiId = () => {
    void handleCopyText(PAYEE_CONFIG.vpa, () => {
      setCopiedVpa(true);
      setHasAttemptedPayment(true);
      setTimeout(() => setCopiedVpa(false), 2000);
    });
  };

  const handleSaveStaticQr = () => {
    setHasAttemptedPayment(true);
  };

  const renderAppIcon = (id: UpiAppId) => {
    switch (id) {
      case 'gpay':
        return <GooglePayIcon className="w-5 h-5" />;
      case 'phonepe':
        return <PhonePeIcon className="w-5 h-5" />;
      case 'paytm':
        return <PaytmIcon className="w-5 h-5" />;
      case 'bhim':
        return <BhimIcon className="w-5 h-5" />;
    }
  };

  // On iOS, only expose apps with documented best-effort schemes (PhonePe, GPay, Paytm)
  const visibleApps = isIos
    ? SUPPORTED_UPI_APPS.filter((app) => Boolean(app.iosSchemeBase))
    : SUPPORTED_UPI_APPS;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center">
      {/* Container Card */}
      <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl backdrop-blur-md relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-20 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none" />

        {/* Payee Profile */}
        <PayeeHeader />

        {/* Amount Input Component */}
        <div className="mt-5 w-full">
          <AmountInput
            amount={amount}
            setAmount={setAmount}
            note={note}
            setNote={setNote}
            autoFocus={false}
          />
        </div>

        {/* Instruction above Path A */}
        <div className="mt-5 w-full rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5 flex items-center justify-between gap-3">
          <div className="text-left min-w-0">
            <p className="text-sm sm:text-base font-bold text-white leading-snug">
              {hasValidAmount
                ? `Enter ₹${normalizedAmount} in your UPI app`
                : 'Enter the amount in your UPI app'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {includeAmount && hasValidAmount
                ? `Pre-fill toggle is ON (am=${normalizedAmount} included in link)`
                : 'Amount is not locked in the link by default to reduce risk declines'}
            </p>
          </div>
          {hasValidAmount && (
            <button
              type="button"
              onClick={handleCopyAmount}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer active:scale-95"
            >
              {copiedAmount ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy amount</span>
                </>
              )}
            </button>
          )}
        </div>

        {uriError && (
          <p className="mt-2 text-xs text-amber-400 text-center">{uriError}</p>
        )}

        {/* THREE TRUSTED PAYMENT PATHS */}
        <div className="mt-4 w-full space-y-3">
          {/* Path A: Open my UPI app (Primary) */}
          <button
            type="button"
            onClick={handleOpenUniversalApp}
            className="w-full py-4 px-5 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition-all shadow-lg active:scale-[0.98] cursor-pointer bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 hover:brightness-110 shadow-emerald-500/20 ring-2 ring-emerald-400/30"
          >
            <span>Open my UPI app</span>
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </button>

          {openedViaIntent && (
            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
              <p className="text-[11px] text-slate-300">
                App chooser opened?{' '}
                <button
                  type="button"
                  onClick={handleOpenUniversalApp}
                  className="text-emerald-400 underline font-medium hover:text-emerald-300 inline-flex items-center gap-0.5 ml-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 inline" /> Open again
                </button>
              </p>
            </div>
          )}

          {/* Path B: Scan / save static QR */}
          <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQrSectionExpanded(!qrSectionExpanded)}
                className="flex items-center gap-2 text-left cursor-pointer flex-1 min-w-0"
              >
                <QrCode className="w-4 h-4 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-200">
                    Scan / save QR
                  </div>
                  <div className="text-[11px] text-slate-400 break-all">
                    Google Pay-issued QR for {PAYEE_CONFIG.vpa}
                  </div>
                </div>
              </button>
              <a
                href={staticQrSrc}
                download={`UPI-QR-${safePayeeFilename}.jpg`}
                onClick={handleSaveStaticQr}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Save image</span>
              </a>
            </div>

            <div className="mt-3 flex flex-col items-center">
              <img
                src={staticQrSrc}
                alt={`Static UPI QR for ${PAYEE_CONFIG.payeeName}`}
                className={`${
                  qrSectionExpanded ? 'w-64' : 'w-44'
                } rounded-xl border border-slate-700/60 bg-white transition-all cursor-pointer`}
                onClick={() => setQrSectionExpanded(!qrSectionExpanded)}
              />
              <p className="mt-2 text-[11px] text-slate-400 text-center">
                Save image, then pick &ldquo;Scan from gallery&rdquo; inside your UPI app.
              </p>
            </div>
          </div>

          {/* Path C: Copy UPI ID */}
          <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-200">
                  Copy UPI ID
                </div>
                <div className="text-xs font-mono text-emerald-400 break-all mt-0.5">
                  {PAYEE_CONFIG.vpa}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyUpiId}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer shrink-0 active:scale-95"
              >
                {copiedVpa ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy UPI ID</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              In your UPI app choose <span className="text-slate-200 font-medium">Pay UPI ID / Contact</span> &rarr; paste &rarr; confirm name shows <span className="text-slate-200 font-medium">{PAYEE_CONFIG.payeeName}</span>
            </p>
          </div>
        </div>

        {/* Post-tap Payment Outcome Confirmation */}
        {hasAttemptedPayment && (
          <PaymentOutcomeFeedback amount={amount} />
        )}

        {/* Collapsed Section: Pre-fill the amount toggle */}
        <div className="mt-5 w-full border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setShowPrefillSection(!showPrefillSection)}
            className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 transition-colors py-1.5 cursor-pointer text-left"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Pre-fill the amount (may be blocked by some UPI apps)</span>
            </span>
            {showPrefillSection ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {showPrefillSection && (
            <div className="mt-2 p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3">
              <div className="text-[11px] text-slate-400 text-left">
                Include <code className="text-slate-200 font-mono">am</code> inside the{' '}
                <code className="text-slate-200 font-mono">upi://pay</code> link. Leave OFF if payments are declined.
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={includeAmount}
                  onChange={(e) => setIncludeAmount(e.target.checked)}
                  className="sr-only peer"
                />
                <span className="w-10 h-5 bg-slate-700 rounded-full peer peer-checked:bg-emerald-500 relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
                <span className="text-xs font-mono text-slate-200 w-7">
                  {includeAmount ? 'ON' : 'OFF'}
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Collapsed Section: Pick a specific app */}
        <div className="mt-2 w-full border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setShowDirectApps(!showDirectApps)}
            className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 transition-colors py-1.5 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
              <span>Pick a specific app</span>
            </span>
            {showDirectApps ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showDirectApps && (
            <div className="mt-2.5 space-y-2">
              {isIos && (
                <p className="text-[11px] text-amber-300/90 text-left">
                  iOS best-effort fallbacks (may fall back to browser error if the app is not installed).
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                {visibleApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => handleSpecificAppPay(app.id)}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all text-xs font-medium bg-slate-800/80 hover:bg-slate-800 border-slate-700/60 hover:border-indigo-500/40 text-slate-200 active:scale-95 cursor-pointer"
                  >
                    <div className="p-1 rounded-lg bg-slate-900 border border-slate-700/50 flex items-center justify-center shrink-0">
                      {renderAppIcon(app.id)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate">{app.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {isIos ? 'iOS fallback' : 'Android intent'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
