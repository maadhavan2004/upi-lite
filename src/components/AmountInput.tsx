// src/components/AmountInput.tsx
import { useRef, useEffect, useState, type ChangeEvent } from 'react';
import { X, MessageSquare, IndianRupee } from 'lucide-react';
import { checkNoteValidity, isValidAmountString, sanitizeAmount } from '../utils/upiBuilder';
import { QUICK_AMOUNTS } from '../config/payee';

interface AmountInputProps {
  amount: string;
  setAmount: (val: string) => void;
  note: string;
  setNote: (val: string) => void;
  autoFocus?: boolean;
}

export const AmountInput = ({
  amount,
  setAmount,
  note,
  setNote,
  autoFocus = true,
}: AmountInputProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [showNote, setShowNote] = useState(Boolean(note && note !== 'UPI Payment'));

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/,/g, '');
    if (isValidAmountString(val)) {
      setAmount(val);
    }
  };

  const handleQuickAmountClick = (val: number) => {
    setAmount(val.toString());
    inputRef.current?.focus();
  };

  const handleClear = () => {
    setAmount('');
    inputRef.current?.focus();
  };

  const noteValidation = checkNoteValidity(note);
  const amountTooHigh = amount !== '' && amount !== '.' && Number(amount) > 100000;
  const amountValid = amount === '' || Boolean(sanitizeAmount(amount));

  return (
    <div className="w-full flex flex-col items-center">
      {/* Amount Card Container */}
      <div className="w-full bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 shadow-xl relative backdrop-blur-sm transition-all focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/20">
        <label htmlFor="amount-input" className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider text-center">
          Amount (INR)
        </label>

        {/* Currency Prefix & Numeric Input Field */}
        <div className="relative flex items-center justify-center py-2">
          <span className="text-3xl sm:text-4xl font-semibold text-slate-400 select-none mr-1.5 flex items-center">
            <IndianRupee className="w-7 h-7 sm:w-9 sm:h-9 stroke-[2.5]" />
          </span>
          <input
            id="amount-input"
            ref={inputRef}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={handleInputChange}
            placeholder="0"
            className="w-40 sm:w-52 text-4xl sm:text-5xl font-extrabold text-white bg-transparent outline-none tracking-tight text-left placeholder:text-slate-600 caret-emerald-400"
          />

          {amount && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear amount"
              className="p-1.5 text-slate-500 hover:text-slate-200 rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {(amountTooHigh || (!amountValid && amount !== '.')) && (
          <p className="text-[11px] text-amber-400 text-center mt-1">
            Enter an amount between ₹0.01 and ₹1,00,000.
          </p>
        )}

        {/* Quick Amount Chips */}
        <div className="mt-4 pt-3 border-t border-slate-800/70">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {QUICK_AMOUNTS.map((val) => {
              const isSelected = amount === val.toString();
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAmountClick(val)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all active:scale-95 cursor-pointer border ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                      : 'bg-slate-800/60 hover:bg-slate-800 text-slate-300 border-slate-700/50 hover:border-slate-600'
                  }`}
                >
                  ₹{val}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note toggle / field */}
        <div className="mt-3.5 pt-2 flex flex-col items-center">
          {!showNote ? (
            <button
              type="button"
              onClick={() => setShowNote(true)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer py-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Add a note / purpose (optional)</span>
            </button>
          ) : (
            <div className="w-full relative">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Purpose (letters, digits, space, -, ., ,)"
                maxLength={50}
                className="w-full text-xs sm:text-sm bg-slate-950/60 border border-slate-700/60 rounded-xl px-3 py-2 pr-8 text-slate-200 placeholder:text-slate-500 outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30"
              />
              <button
                type="button"
                aria-label="Clear note"
                onClick={() => {
                  setNote('');
                  setShowNote(false);
                }}
                className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              {!noteValidation.valid && (
                <p className="mt-1 text-[11px] text-amber-400 text-left">
                  {noteValidation.error}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
