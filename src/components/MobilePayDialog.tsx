// src/components/MobilePayDialog.tsx
import { useState } from 'react';
import { ArrowRight, Smartphone, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { AmountInput } from './AmountInput';
import { PayeeHeader } from './PayeeHeader';
import { PaymentOutcomeFeedback } from './PaymentOutcomeFeedback';
import { PAYEE_CONFIG } from '../config/payee';
import { isIosDevice } from '../utils/deviceDetect';
import {
  buildUpiUri,
  buildAppTargetedUri,
  checkNoteValidity,
  isAmountWithinConfig,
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
}

export const MobilePayDialog = ({
  amount,
  setAmount,
  note,
  setNote,
}: MobilePayDialogProps) => {
  const [hasTappedPay, setHasTappedPay] = useState(false);
  const [showDirectApps, setShowDirectApps] = useState(false);
  const [uriError, setUriError] = useState<string | null>(null);

  const isIos = isIosDevice();
  const minAmount = PAYEE_CONFIG.minAmount ?? 0.01;
  const maxAmount = PAYEE_CONFIG.maxAmount ?? 100000;
  const normalizedAmount = sanitizeAmount(amount);
  const isAmountValid =
    Boolean(normalizedAmount) && isAmountWithinConfig(normalizedAmount, minAmount, maxAmount);

  const trimmedNote = note.trim();
  const noteValidity = checkNoteValidity(trimmedNote);

  const getUriOptions = () => ({
    amount: normalizedAmount,
    note: trimmedNote || undefined,
    includeAmount: true,
    includeNote: Boolean(trimmedNote && noteValidity.valid),
  });

  const handlePayPrimary = () => {
    setUriError(null);
    if (!isAmountValid) return;

    try {
      const uri = buildUpiUri(getUriOptions());
      setHasTappedPay(true);
      window.location.href = uri;
    } catch (err) {
      setUriError(err instanceof Error ? err.message : 'Unable to build UPI link.');
    }
  };

  const handleSpecificAppPay = (appId: UpiAppId) => {
    setUriError(null);
    if (!isAmountValid) return;

    try {
      const platform = isIos ? 'ios' : 'android';
      const uri = buildAppTargetedUri(appId, platform, getUriOptions());
      setHasTappedPay(true);
      window.location.href = uri;
    } catch (err) {
      setUriError(err instanceof Error ? err.message : 'Unable to build UPI link.');
    }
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

        {/* Presets & Amount Input Component */}
        <div className="mt-5 w-full">
          <AmountInput
            amount={amount}
            setAmount={setAmount}
            note={note}
            setNote={setNote}
            autoFocus={PAYEE_CONFIG.allowCustomAmount ?? true}
          />
        </div>

        {uriError && (
          <p className="mt-3 text-xs text-amber-400 text-center">{uriError}</p>
        )}

        {/* Primary CTA: "Pay ₹X with UPI" (with am pre-filled by default) */}
        <div className="mt-5 w-full flex flex-col items-center">
          <button
            type="button"
            onClick={handlePayPrimary}
            disabled={!isAmountValid}
            className={`w-full py-4 px-5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-all shadow-lg active:scale-[0.98] ${
              isAmountValid
                ? 'cursor-pointer bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 hover:brightness-110 shadow-emerald-500/20 ring-2 ring-emerald-400/30'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/40'
            }`}
          >
            <span>
              {isAmountValid ? `Pay ₹${normalizedAmount} with UPI` : 'Select or enter an amount'}
            </span>
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </button>

          <p className="mt-2 text-[11px] text-slate-400 text-center leading-relaxed">
            The amount will be filled in your UPI app. Check it before confirming.
          </p>

          {hasTappedPay && (
            <div className="mt-3 w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
              <p className="text-[11px] text-slate-300">
                App chooser didn&apos;t open?{' '}
                <button
                  type="button"
                  onClick={handlePayPrimary}
                  disabled={!isAmountValid}
                  className="text-emerald-400 underline font-medium hover:text-emerald-300 inline-flex items-center gap-0.5 ml-1 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3 h-3 inline" /> Open again
                </button>
              </p>
            </div>
          )}

          {/* Post-Tap Outcome Confirmation & Stepped Fallback Ladder */}
          {hasTappedPay && (
            <PaymentOutcomeFeedback amount={amount} note={note} />
          )}

          {/* Secondary Section: Pick a specific app (Android intent URIs / iOS fallbacks) */}
          <div className="mt-5 w-full border-t border-slate-800/80 pt-3">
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
                    iOS best-effort fallbacks (may fail if the app is not installed).
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {visibleApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      disabled={!isAmountValid}
                      onClick={() => handleSpecificAppPay(app.id)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all text-xs font-medium ${
                        isAmountValid
                          ? 'bg-slate-800/80 hover:bg-slate-800 border-slate-700/60 hover:border-indigo-500/40 text-slate-200 active:scale-95 cursor-pointer'
                          : 'bg-slate-800/30 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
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
    </div>
  );
};
