import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'primary' | 'compact' }> = ({
  variant = 'primary',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <p className="text-xs text-[#4C6771]">
        Installed as a standalone web app on this device.
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#008B89] text-white text-xs font-semibold hover:bg-[#07585E] transition-colors cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#008B89] text-white text-sm font-semibold hover:bg-[#07585E] transition-colors cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#008B89]/30 bg-white text-[#07585E] text-sm font-semibold hover:bg-[#DFF3F2] transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isIOS ? 'Install on iPhone / iPad' : 'How to install PWA'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-[#D2E8EE]">
            <div className="flex items-start justify-between gap-3">
              <h3 id="pwa-guide-title" className="text-base font-bold text-[#152C37]">
                Install AnatoScan AI
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center text-[#4C6771] hover:text-[#152C37] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-2 space-y-2.5 text-sm text-[#4C6771] leading-relaxed">
              <p>
                <strong className="text-[#152C37]">Android (Chrome):</strong> Open the browser menu (three dots) and tap <em>Install app</em> or <em>Add to Home screen</em>.
              </p>
              <p>
                <strong className="text-[#152C37]">iPhone / iPad (Safari):</strong> Tap the <em>Share</em> icon, then select <em>Add to Home Screen</em>.
              </p>
              <p className="text-xs pt-1 border-t border-[#EAF2F5]">
                This is a browser-based Progressive Web App (PWA). A native Android APK has not been built or published.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#008B89] text-white text-sm font-semibold hover:bg-[#07585E] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 rounded-xl bg-[#07585E] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — cached atlas available</span>
    </div>
  );
};
