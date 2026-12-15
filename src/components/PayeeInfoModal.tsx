// src/components/PayeeInfoModal.tsx
import { useState } from 'react';
import { X, Info, Check, Copy } from 'lucide-react';
import { PAYEE_CONFIG } from '../config/payee';
import { buildUpiUri, resolvePayeeModeAndMc, sanitizeAmount } from '../utils/upiBuilder';
import type { VariantId } from '../types/payment';

interface PayeeInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: string;
  activeVariant: VariantId;
}

export const PayeeInfoModal = ({
  isOpen,
  onClose,
  amount,
  activeVariant,
}: PayeeInfoModalProps) => {
  const [copied, setCopied] = useState(false);
  if (!isOpen) return null;

  const normalizedAmount = sanitizeAmount(amount);
  let currentUri = '';
  let uriError: string | null = null;
  try {
    currentUri = buildUpiUri(activeVariant, {
      amount: normalizedAmount || undefined,
    });
  } catch (err) {
    uriError = err instanceof Error ? err.message : 'Unable to build URI';
  }

  const { effectiveMode, merchantCode } = resolvePayeeModeAndMc(PAYEE_CONFIG);

  const handleCopyUri = () => {
    if (!currentUri) return;
    navigator.clipboard.writeText(currentUri);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-slate-100 text-sm">Payee &amp; UPI URI Details</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs text-slate-300">
          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
            <span className="text-slate-400">Active Variant</span>
            <span className="font-mono text-emerald-300">{activeVariant}</span>
          </div>

          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
            <span className="text-slate-400">Mode</span>
            <span className="font-mono text-slate-200">{effectiveMode}</span>
          </div>

          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
            <span className="text-slate-400">Payee Name (pn)</span>
            <span className="font-medium text-white">{PAYEE_CONFIG.payeeName}</span>
          </div>

          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
            <span className="text-slate-400">UPI ID (pa)</span>
            <span className="font-mono text-emerald-400 break-all text-right ml-2">{PAYEE_CONFIG.vpa}</span>
          </div>

          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
            <span className="text-slate-400">Bank / App</span>
            <span className="text-slate-200">
              {PAYEE_CONFIG.bankName || '—'}
              {PAYEE_CONFIG.provider ? ` (${PAYEE_CONFIG.provider})` : ''}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
            <span className="text-slate-400">Merchant Code (mc)</span>
            <span className="font-mono text-slate-200">{merchantCode || 'Not set (omitted)'}</span>
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <span className="text-slate-400">Current UPI URI:</span>
            {uriError ? (
              <div className="p-2.5 rounded-xl bg-red-950/40 font-mono text-[11px] text-red-300 border border-red-800/60">
                {uriError}
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-950 font-mono text-[11px] text-slate-300 break-all border border-slate-800">
                {currentUri}
              </div>
            )}
            {currentUri && (
              <button
                type="button"
                onClick={handleCopyUri}
                className="mt-1 self-start inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">URI Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy raw URI</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="mt-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
