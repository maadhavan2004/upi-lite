// src/components/DeviceModeToggle.tsx
import { Smartphone, Monitor, Cpu } from 'lucide-react';
import type { DeviceMode } from '../utils/deviceDetect';

interface DeviceModeToggleProps {
  mode: DeviceMode;
  setMode: (mode: DeviceMode) => void;
  detectedIsMobile: boolean;
}

export const DeviceModeToggle = ({
  mode,
  setMode,
  detectedIsMobile,
}: DeviceModeToggleProps) => {
  return (
    <div className="flex items-center gap-0.5 sm:gap-1 p-1 bg-slate-900/90 border border-slate-800 rounded-full shadow-lg backdrop-blur-md">
      <button
        type="button"
        onClick={() => setMode('auto')}
        className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
          mode === 'auto'
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title={`Auto-detected: ${detectedIsMobile ? 'Mobile' : 'Desktop'}`}
      >
        <Cpu className="w-3.5 h-3.5 shrink-0" />
        <span>Auto ({detectedIsMobile ? 'Mobile' : 'PC'})</span>
      </button>

      <button
        type="button"
        onClick={() => setMode('mobile')}
        className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
          mode === 'mobile'
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title="Force Mobile Pay Dialog"
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>Mobile</span>
      </button>

      <button
        type="button"
        onClick={() => setMode('desktop')}
        className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
          mode === 'desktop'
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title="Force Desktop Scannable QR"
      >
        <Monitor className="w-3.5 h-3.5 shrink-0" />
        <span>Desktop<span className="hidden sm:inline"> QR</span></span>
      </button>
    </div>
  );
};
