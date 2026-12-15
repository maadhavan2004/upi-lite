// src/components/PaymentOutcomeFeedback.tsx
import { useState, type ChangeEvent } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Download,
  Clock,
  QrCode,
  UserCheck,
} from 'lucide-react';
import { PAYEE_CONFIG } from '../config/payee';
import { buildUpiUri, checkNoteValidity, sanitizeAmount } from '../utils/upiBuilder';

interface PaymentOutcomeFeedbackProps {
  amount: string;
  note: string;
  onReset?: () => void;
}

type OutcomeStep = 'prompt' | 'paid' | 'failed';
type FallbackId = 'without-amount' | 'static-qr' | 'copy-vpa';

const UTR_REGEX = /^\d{12}$/;

/**
 * Explicit user-confirmed payment outcome flow & stepped fallback ladder.
 * Success/confetti appear ONLY after the user explicitly confirms "Yes, I paid".
 */
export const PaymentOutcomeFeedback = ({
  amount,
  note,
  onReset,
}: PaymentOutcomeFeedbackProps) => {
  const [step, setStep] = useState<OutcomeStep>('prompt');
  const [utr, setUtr] = useState('');
  const [utrError, setUtrError] = useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Persist which fallback steps the user used in component state only
  const [usedFallbacks, setUsedFallbacks] = useState<FallbackId[]>([]);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [showQrPreview, setShowQrPreview] = useState(false);

  const normalizedAmount = sanitizeAmount(amount);
  const amountDisplay = normalizedAmount ? `₹${normalizedAmount}` : 'UPI payment';
  const staticQrSrc = PAYEE_CONFIG.profileImage || '/payee-qr-reference.jpg';
  const safePayeeFilename =
    PAYEE_CONFIG.payeeName.trim().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'payee';

  const markFallbackUsed = (id: FallbackId) => {
    setUsedFallbacks((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  };

  const handleConfirmPaid = () => {
    setStep('paid');
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#10b981', '#3b82f6', '#6366f1', '#f59e0b'],
      });
    } catch {
      // Ignore confetti failures in non-browser/reduced-motion environments
    }
  };

  const handleUtrChange = (e: ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 12);
    setUtr(digitsOnly);
    if (digitsOnly.length > 0 && digitsOnly.length !== 12) {
      setUtrError('UTR / UPI reference must be exactly 12 digits (or leave blank).');
    } else {
      setUtrError(null);
    }
  };

  const handleCopyReceipt = async () => {
    const trimmedUtr = utr.trim();
    if (trimmedUtr && !UTR_REGEX.test(trimmedUtr)) {
      setUtrError('UTR / UPI reference must be exactly 12 digits (or leave blank).');
      return;
    }

    const formattedDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const amountPhrase = normalizedAmount ? `Paid ₹${normalizedAmount}` : 'Paid';
    const refPart = trimmedUtr ? `, ref ${trimmedUtr}` : '';
    const receiptText = `${amountPhrase} to ${PAYEE_CONFIG.payeeName} (${PAYEE_CONFIG.vpa}) on ${formattedDate}${refPart}`;

    await copyText(receiptText);
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2500);
  };

  const handleOpenWithoutAmount = () => {
    markFallbackUsed('without-amount');
    const trimmedNote = note.trim();
    const noteValid = Boolean(trimmedNote && checkNoteValidity(trimmedNote).valid);
    const uri = buildUpiUri({
      includeAmount: false,
      includeNote: noteValid,
      note: noteValid ? trimmedNote : undefined,
    });
    window.location.href = uri;
  };

  const handleCopyAmount = async () => {
    if (!normalizedAmount) return;
    await copyText(normalizedAmount);
    setCopiedAmount(true);
    setTimeout(() => setCopiedAmount(false), 2000);
  };

  const handleCopyVpa = async () => {
    markFallbackUsed('copy-vpa');
    await copyText(PAYEE_CONFIG.vpa);
    setCopiedVpa(true);
    setTimeout(() => setCopiedVpa(false), 2000);
  };

  return (
    <div className="mt-5 w-full rounded-2xl border border-slate-700/70 bg-slate-950/75 p-4 text-left">
      {step === 'prompt' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-200 text-center">
            Did the payment go through?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleConfirmPaid}
              className="py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Yes, I paid
            </button>
            <button
              type="button"
              onClick={() => setStep('failed')}
              className="py-2.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              It didn&apos;t work
            </button>
          </div>
        </div>
      )}

      {step === 'paid' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold">
              Thank you! Confirmation recorded ({amountDisplay}).
            </span>
          </div>

          <div>
            <label
              htmlFor="utr-input"
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              UTR / UPI Reference Number (optional, 12 digits)
            </label>
            <input
              id="utr-input"
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={utr}
              onChange={handleUtrChange}
              placeholder="e.g. 412345678901"
              className="w-full rounded-xl bg-slate-900 border border-slate-700/70 px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-600 outline-none focus:border-emerald-500/60"
            />
            {utrError && (
              <p className="mt-1 text-[11px] text-amber-400">{utrError}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyReceipt()}
              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedReceipt ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Receipt Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy receipt message</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('prompt');
                onReset?.();
              }}
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {step === 'failed' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold">
                Fallback steps if payment was declined
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep('prompt')}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 underline cursor-pointer shrink-0"
            >
              Back
            </button>
          </div>

          {/* Step 1: Wait a few hours */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>1. Wait a few hours before retrying</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Repeated declines in a short window raise the payer&apos;s risk score in UPI apps and banks.
            </p>
          </div>

          {/* Step 2: Open without an amount */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                2. Open my UPI app without an amount
              </span>
              {usedFallbacks.includes('without-amount') && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                  Used
                </span>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">
                {normalizedAmount ? `Enter ₹${normalizedAmount}` : 'Enter the amount in your app'}
              </span>
              {normalizedAmount && (
                <button
                  type="button"
                  onClick={() => void handleCopyAmount()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer shrink-0"
                >
                  {copiedAmount ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-400" />
                      <span>Copy amount</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpenWithoutAmount}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Open my UPI app without an amount</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step 3: Scan the static QR */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowQrPreview(!showQrPreview);
                  markFallbackUsed('static-qr');
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 text-left cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>3. Scan the QR</span>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                {usedFallbacks.includes('static-qr') && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                    Used
                  </span>
                )}
                <a
                  href={staticQrSrc}
                  download={`UPI-QR-${safePayeeFilename}.jpg`}
                  onClick={() => markFallbackUsed('static-qr')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200"
                >
                  <Download className="w-3 h-3 text-slate-400" />
                  <span>Save image</span>
                </a>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <img
                src={staticQrSrc}
                alt={`Static UPI QR for ${PAYEE_CONFIG.payeeName}`}
                className="w-40 rounded-xl border border-slate-700/60 bg-white cursor-pointer"
                onClick={() => {
                  setShowQrPreview(!showQrPreview);
                  markFallbackUsed('static-qr');
                }}
              />
              <p className="mt-1.5 text-[11px] text-slate-400 text-center">
                Save image, then choose &ldquo;Scan from gallery&rdquo; in any UPI app.
              </p>
            </div>
          </div>

          {/* Step 4: Pay to UPI ID */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                4. Pay to UPI ID
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {usedFallbacks.includes('copy-vpa') && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                    Used
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopyVpa()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
                >
                  {copiedVpa ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-400" />
                      <span>Copy UPI ID</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="text-[11px] font-mono text-emerald-400 break-all">
              {PAYEE_CONFIG.vpa}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              In your UPI app choose <span className="text-slate-200 font-medium">Pay UPI ID / Contact</span> &rarr; paste &rarr; confirm name shows <span className="text-slate-200 font-medium">{PAYEE_CONFIG.payeeName}</span>.
            </p>
          </div>

          {/* Step 5: Try another app or payer bank account */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>5. Try a different UPI app or bank account</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              If every method declines, try another UPI app or a different bank account as payer, or contact the payer&apos;s bank.
            </p>
          </div>

          <button
            type="button"
            onClick={handleConfirmPaid}
            className="w-full py-2 px-3 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold cursor-pointer"
          >
            It worked after fallback — Yes, I paid
          </button>
        </div>
      )}
    </div>
  );
};
