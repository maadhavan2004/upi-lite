// src/components/DesktopQrPlaceholder.tsx
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Monitor,
  Smartphone,
  Copy,
  Check,
  Download,
  ScanLine,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PayeeHeader } from './PayeeHeader';
import { AmountInput } from './AmountInput';
import { PAYEE_CONFIG } from '../config/payee';
import { buildUniversalUpiUri, checkNoteValidity, sanitizeAmount } from '../utils/upiBuilder';
import { GooglePayIcon, PhonePeIcon, PaytmIcon, BhimIcon } from './UpiBrandIcons';

interface DesktopQrPlaceholderProps {
  amount: string;
  setAmount: (val: string) => void;
  note: string;
  setNote: (val: string) => void;
  includeAmount: boolean;
  setIncludeAmount: (val: boolean) => void;
}

type DesktopQrTab = 'generated' | 'static';

export const DesktopQrPlaceholder = ({
  amount,
  setAmount,
  note,
  setNote,
  includeAmount,
  setIncludeAmount,
}: DesktopQrPlaceholderProps) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<DesktopQrTab>('generated');
  const [showPrefillSection, setShowPrefillSection] = useState(false);

  const normalizedAmount = sanitizeAmount(amount);
  const hasValidAmount = Boolean(normalizedAmount);
  const trimmedNote = note.trim();
  const noteValidity = checkNoteValidity(trimmedNote);

  let upiUri = '';
  let uriError: string | null = null;
  try {
    upiUri = buildUniversalUpiUri({
      amount: normalizedAmount || undefined,
      note: trimmedNote || undefined,
      includeAmount,
      includeNote: Boolean(trimmedNote && noteValidity.valid),
      includeTr: false,
    });
  } catch (err) {
    uriError = err instanceof Error ? err.message : 'Unable to build UPI URI';
  }

  const safePayeeFilename =
    PAYEE_CONFIG.payeeName.trim().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'payee';

  const staticQrSrc = PAYEE_CONFIG.profileImage || '/payee-qr-reference.jpg';

  const handleCopyLink = async () => {
    if (!upiUri) return;
    try {
      await navigator.clipboard.writeText(upiUri);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = upiUri;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadQr = () => {
    const svg = document.getElementById('upi-qr-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 600;
      canvas.height = 600;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 40, 40, 520, 520);
      }
      const a = document.createElement('a');
      a.download = `UPI-QR-${safePayeeFilename}${includeAmount && hasValidAmount ? `-INR-${normalizedAmount}` : ''}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };

    img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      {/* Desktop Notice Banner */}
      <div className="w-full mb-6 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 flex items-start sm:items-center gap-3.5 backdrop-blur-sm">
        <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 shrink-0">
          <Monitor className="w-5 h-5" />
        </div>
        <div className="flex-1 text-left">
          <h2 className="text-sm font-semibold text-indigo-200">
            Desktop Browser Detected
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            UPI apps run on a mobile device. Scan the QR code below with any UPI app on your phone and enter the amount inside the app.
          </p>
        </div>
      </div>

      {/* Main Split Grid (Card & QR) */}
      <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md relative overflow-hidden">
        {/* Left Column: Payee Info & Amount Input */}
        <div className="md:col-span-6 flex flex-col justify-between space-y-6">
          <div>
            <PayeeHeader />

            <div className="mt-6">
              <AmountInput
                amount={amount}
                setAmount={setAmount}
                note={note}
                setNote={setNote}
                autoFocus={false}
              />
            </div>

            {/* Collapsed Pre-fill Amount Toggle */}
            <div className="mt-4 pt-3 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowPrefillSection(!showPrefillSection)}
                className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 transition-colors py-1 cursor-pointer text-left"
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
                  <span className="text-[11px] text-slate-400">
                    Include <code className="text-slate-200 font-mono">am</code> in the generated QR code.
                  </span>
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
          </div>

          {/* Quick Guidance Steps */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <ScanLine className="w-4 h-4 text-emerald-400" />
              How to pay
            </h3>
            <ol className="text-xs text-slate-400 space-y-2 list-decimal list-inside leading-relaxed">
              <li>
                Open <span className="text-slate-200 font-medium">Google Pay</span>, <span className="text-slate-200 font-medium">PhonePe</span>, <span className="text-slate-200 font-medium">Paytm</span>, or any UPI app.
              </li>
              <li>
                Select <span className="text-slate-200 font-medium">Scan QR</span> and point at the code.
              </li>
              <li>
                {includeAmount && hasValidAmount && activeTab === 'generated' ? (
                  <>
                    Amount <span className="text-emerald-400 font-medium">(₹{normalizedAmount})</span> is pre-filled in the QR. Confirm the name shows{' '}
                    <span className="text-slate-200 font-medium">{PAYEE_CONFIG.payeeName}</span>.
                  </>
                ) : (
                  <>
                    Enter {hasValidAmount ? <span className="text-emerald-400 font-medium">₹{normalizedAmount}</span> : 'the amount'} in your UPI app and confirm the name shows{' '}
                    <span className="text-slate-200 font-medium">{PAYEE_CONFIG.payeeName}</span>.
                  </>
                )}
              </li>
            </ol>
          </div>
        </div>

        {/* Right Column: Scannable QR Code (Generated vs Static Tab) */}
        <div className="md:col-span-6 flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-950/70 border border-slate-800/80 relative">
          {/* Tabs */}
          <div className="w-full flex items-center justify-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl mb-4">
            <button
              type="button"
              onClick={() => setActiveTab('generated')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'generated'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Generated QR
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('static')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'static'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Static QR Image
            </button>
          </div>

          {/* Header over QR */}
          <div className="flex items-center justify-between w-full mb-3 px-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Scan with any UPI App</span>
            </div>
            {hasValidAmount && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                ₹{normalizedAmount}
              </span>
            )}
          </div>

          {/* QR Code Frame */}
          {activeTab === 'generated' ? (
            uriError || !upiUri ? (
              <div className="w-[220px] h-[220px] rounded-2xl bg-red-950/30 border border-red-800/60 flex items-center justify-center p-4 text-center text-xs text-red-300">
                {uriError || 'Invalid UPI configuration'}
              </div>
            ) : (
              <div className="relative p-4 rounded-2xl bg-white shadow-2xl shadow-emerald-500/10 ring-4 ring-slate-800/80">
                <QRCodeSVG
                  id="upi-qr-svg"
                  value={upiUri}
                  size={220}
                  level="M"
                  includeMargin={false}
                  className="rounded-lg"
                />
              </div>
            )
          ) : (
            <div className="relative p-2 rounded-2xl bg-white shadow-2xl ring-4 ring-slate-800/80">
              <img
                src={staticQrSrc}
                alt={`Static UPI QR for ${PAYEE_CONFIG.payeeName}`}
                className="w-[220px] h-auto rounded-lg object-contain"
              />
            </div>
          )}

          {/* Status indicator */}
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400 text-center">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span>
              {activeTab === 'static'
                ? `Google Pay-issued static QR for ${PAYEE_CONFIG.vpa}`
                : includeAmount && hasValidAmount
                ? `QR pre-filled with ₹${normalizedAmount}`
                : 'Amount-less QR (enter amount in your UPI app)'}
            </span>
          </div>

          {/* Supported UPI Apps Row */}
          <div className="mt-5 w-full flex items-center justify-center gap-3 py-2 px-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div title="Google Pay"><GooglePayIcon className="w-5 h-5" /></div>
            <div title="PhonePe"><PhonePeIcon className="w-5 h-5" /></div>
            <div title="Paytm"><PaytmIcon className="w-5 h-5" /></div>
            <div title="BHIM"><BhimIcon className="w-5 h-5" /></div>
          </div>

          {/* Actions: Copy Link & Download QR */}
          <div className="mt-4 flex items-center gap-2 w-full">
            <button
              type="button"
              onClick={handleCopyLink}
              disabled={!upiUri}
              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy UPI Link</span>
                </>
              )}
            </button>

            {activeTab === 'generated' ? (
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!upiUri}
                title="Download QR code image"
                className="py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Save QR</span>
              </button>
            ) : (
              <a
                href={staticQrSrc}
                download={`UPI-Static-QR-${safePayeeFilename}.jpg`}
                className="py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Save image</span>
              </a>
            )}
          </div>

          <p className="mt-4 text-[11px] text-slate-500 text-center">
            Confirm the name in your UPI app shows {PAYEE_CONFIG.payeeName}.
          </p>
        </div>
      </div>
    </div>
  );
};
