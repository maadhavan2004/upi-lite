// src/components/PayeeHeader.tsx
import { useState } from 'react';
import { Copy, Check, Building2, User } from 'lucide-react';
import { PAYEE_CONFIG } from '../config/payee';

export const PayeeHeader = () => {
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleCopyVpa = async () => {
    try {
      await navigator.clipboard.writeText(PAYEE_CONFIG.vpa);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = PAYEE_CONFIG.vpa;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const initials = PAYEE_CONFIG.payeeName
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const isMerchantMode = PAYEE_CONFIG.mode === 'merchant' && Boolean(PAYEE_CONFIG.merchantCode?.trim());

  return (
    <div className="flex flex-col items-center text-center">
      {/* Avatar Container */}
      <div className="relative mb-3">
        <div className="w-20 h-20 rounded-full ring-2 ring-slate-700/80 p-1 bg-gradient-to-tr from-slate-700/40 to-indigo-500/20 shadow-lg">
          <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 flex items-center justify-center relative">
            {PAYEE_CONFIG.profileImage && !imgFailed ? (
              <img
                src={PAYEE_CONFIG.profileImage}
                alt={PAYEE_CONFIG.payeeName}
                className="w-full h-full object-cover object-top scale-125"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <span className="font-bold text-2xl text-slate-200 tracking-wider">
                {initials}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Payee Name */}
      <div className="flex items-center gap-1.5 mb-1">
        <h1 className="text-xl font-bold tracking-tight text-white">
          {PAYEE_CONFIG.payeeName}
        </h1>
      </div>

      {/* VPA / UPI ID Badge with Copy */}
      <div className="flex items-center gap-2 mt-1">
        <button
          type="button"
          onClick={handleCopyVpa}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono rounded-full bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60 hover:border-slate-600 transition-all cursor-pointer group active:scale-95"
          title="Click to copy UPI ID"
        >
          <span className="break-all">{PAYEE_CONFIG.vpa}</span>
          {copied ? (
            <span className="flex items-center gap-1 text-emerald-400 font-semibold font-sans shrink-0">
              <Check className="w-3.5 h-3.5" />
              <span>Copied!</span>
            </span>
          ) : (
            <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-200 transition-colors shrink-0" />
          )}
        </button>
      </div>

      {/* Bank & Account Mode Info */}
      <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400 font-medium">
        <span className="inline-flex items-center gap-1">
          <Building2 className="w-3 h-3 text-slate-500" />
          {PAYEE_CONFIG.bankName || 'UPI Bank'}
        </span>
        <span className="w-1 h-1 rounded-full bg-slate-600"></span>
        <span className="inline-flex items-center gap-1 text-slate-300">
          <User className="w-3 h-3 text-slate-500" />
          {isMerchantMode ? 'Merchant UPI ID' : 'Personal UPI ID'}
        </span>
      </div>

      {/* Honest Payee Confirmation Notice */}
      <p className="mt-2.5 text-xs text-slate-300 bg-slate-800/50 border border-slate-700/50 rounded-xl px-3 py-2 max-w-xs leading-relaxed">
        {isMerchantMode
          ? `Paying a configured merchant UPI ID. Confirm the name in your UPI app shows: ${PAYEE_CONFIG.payeeName}.`
          : `Paying a personal UPI ID. Confirm the name in your UPI app shows: ${PAYEE_CONFIG.payeeName}.`}
      </p>
    </div>
  );
};
