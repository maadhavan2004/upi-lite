// src/components/PaymentOutcomeFeedback.tsx
import { useState, type ChangeEvent } from 'react';
import confetti from 'canvas-confetti';
import { Check, Copy, CheckCircle2, AlertTriangle } from 'lucide-react';
import { PAYEE_CONFIG } from '../config/payee';
import { sanitizeAmount } from '../utils/upiBuilder';

interface PaymentOutcomeFeedbackProps {
  amount: string;
  onDismiss?: () => void;
}

type OutcomeStep = 'prompt' | 'paid' | 'failed';

const UTR_REGEX = /^\d{12}$/;

/**
 * Explicit user-confirmed payment outcome flow.
 * A browser cannot observe UPI app results, so success/confetti only appear after the user taps "Yes, I paid".
 */
export const PaymentOutcomeFeedback = ({
  amount,
  onDismiss,
}: PaymentOutcomeFeedbackProps) => {
  const [step, setStep] = useState<OutcomeStep>('prompt');
  const [utr, setUtr] = useState('');
  const [utrError, setUtrError] = useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const normalizedAmount = sanitizeAmount(amount);
  const amountDisplay = normalizedAmount ? `₹${normalizedAmount}` : 'UPI payment';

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

    try {
      await navigator.clipboard.writeText(receiptText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = receiptText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2500);
  };

  return (
    <div className="mt-4 w-full rounded-2xl border border-slate-700/70 bg-slate-950/70 p-4 text-left">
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
              onClick={handleCopyReceipt}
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
                onDismiss?.();
              }}
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {step === 'failed' && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold">
              What to try next
            </span>
          </div>
          <ul className="text-[11px] text-slate-300 space-y-1.5 list-disc list-inside leading-relaxed">
            <li>Wait a few hours before retrying (repeated declines increase risk flags).</li>
            <li>Try another UPI app on your phone.</li>
            <li>Try paying by scanning/saving the static QR (Path B) or typing the UPI ID manually (Path C).</li>
            <li>Try a different bank account or payer account.</li>
            <li>Contact the payer&apos;s bank or PSP support if every method declines.</li>
          </ul>
          <button
            type="button"
            onClick={() => setStep('prompt')}
            className="mt-1 text-[11px] text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
          >
            Back
          </button>
        </div>
      )}
    </div>
  );
};
