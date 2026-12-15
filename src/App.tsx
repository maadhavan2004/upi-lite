// src/App.tsx
import { useState, useEffect } from 'react';
import { isMobileDevice, type DeviceMode } from './utils/deviceDetect';
import { MobilePayDialog } from './components/MobilePayDialog';
import { DesktopQrPlaceholder } from './components/DesktopQrPlaceholder';
import { DeviceModeToggle } from './components/DeviceModeToggle';
import { PayeeInfoModal } from './components/PayeeInfoModal';
import { LabPanel } from './components/LabPanel';
import { Zap, Info } from 'lucide-react';
import { PAYEE_CONFIG } from './config/payee';
import { resolveActiveVariant } from './utils/upiBuilder';

export function App() {
  const [amount, setAmount] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [withoutAmount, setWithoutAmount] = useState<boolean>(false);
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('auto');
  const [detectedIsMobile, setDetectedIsMobile] = useState<boolean>(true);
  const [showInfoModal, setShowInfoModal] = useState<boolean>(false);

  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isLabMode =
    searchParams?.get('debug') === '1' || searchParams?.get('lab') === '1';
  const activeVariant = resolveActiveVariant();

  useEffect(() => {
    document.title = `UPI Lite — ${PAYEE_CONFIG.payeeName}`;
  }, []);

  // Detect device on mount and whenever window resizes
  useEffect(() => {
    const checkDevice = () => {
      setDetectedIsMobile(isMobileDevice());
    };

    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  // Determine whether to show Mobile dialog or Desktop QR placeholder
  const isMobileView =
    deviceMode === 'mobile'
      ? true
      : deviceMode === 'desktop'
      ? false
      : detectedIsMobile;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-x-hidden">
      {/* Background radial ambiance */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 -right-32 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      <header className="w-full max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
        {/* Brand Logo */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-indigo-600 p-0.5 shadow-md shadow-emerald-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Zap className="w-4 h-4 text-emerald-400 fill-emerald-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white">
                UPI<span className="text-emerald-400">Lite</span>
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                {PAYEE_CONFIG.mode === 'merchant' && PAYEE_CONFIG.merchantCode ? 'P2M' : 'P2P'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Client-Side UPI Helper</p>
          </div>
        </div>

        {/* Device Switcher (Auto / Mobile / PC) for testing & flexibility */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 max-w-full flex-wrap">
          <DeviceModeToggle
            mode={deviceMode}
            setMode={setDeviceMode}
            detectedIsMobile={detectedIsMobile}
          />

          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="View Payee Configuration & UPI URI"
            aria-label="View Payee Configuration & UPI URI"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 relative z-10 w-full">
        {isMobileView ? (
          <MobilePayDialog
            amount={amount}
            setAmount={setAmount}
            note={note}
            setNote={setNote}
            activeVariant={activeVariant}
          />
        ) : (
          <DesktopQrPlaceholder
            amount={amount}
            setAmount={setAmount}
            note={note}
            setNote={setNote}
            withoutAmount={withoutAmount}
            setWithoutAmount={setWithoutAmount}
            activeVariant={activeVariant}
          />
        )}

        {isLabMode && (
          <LabPanel amount={amount} note={note} activeVariant={activeVariant} />
        )}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl mx-auto px-4 py-5 text-center text-xs text-slate-500 relative z-10">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>Client-Side Only (No Backend, No Data Retention)</span>
          <span>•</span>
          <span className="font-mono text-slate-400 break-all">
            Payee: {PAYEE_CONFIG.vpa}
          </span>
        </div>
      </footer>

      {/* Modal for URI & Payee Details */}
      <PayeeInfoModal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        amount={amount}
        activeVariant={withoutAmount ? 'V0' : activeVariant}
      />
    </div>
  );
}

export default App;
