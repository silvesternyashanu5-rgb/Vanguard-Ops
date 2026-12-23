import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 px-2.5 py-1 lg:px-3 lg:py-1.5 rounded bg-amber-500/20 border border-amber-400/70 hover:bg-amber-500 hover:text-black text-amber-300 text-[10px] lg:text-xs font-mono-tactical font-bold uppercase tracking-wider transition-all shadow-sm"
        title="Install Vanguard Ops as a standalone app"
      >
        <Download className="w-3.5 h-3.5" />
        <span>INSTALL APP</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 lg:px-3 lg:py-1.5 rounded bg-black/70 border border-cyan-400/60 hover:border-cyan-300 text-cyan-300 text-[10px] lg:text-xs font-mono-tactical font-bold uppercase tracking-wider transition-all"
          title="Install on iPhone or iPad"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>ADD APP</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded bg-zinc-950 border border-amber-500/60 p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                <h3 className="font-heading font-bold text-base tracking-wide text-amber-400 uppercase">
                  Install on iPhone / iPad
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="text-zinc-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 space-y-2 text-xs font-mono-tactical text-zinc-200 leading-relaxed">
                <p>1. Tap the <strong>Share</strong> icon in your Safari toolbar.</p>
                <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                <p className="text-amber-300/90">3. Launch Vanguard Ops from your home screen in fullscreen app mode.</p>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded bg-amber-500 py-2 text-xs font-mono-tactical font-black uppercase tracking-wider text-black hover:bg-amber-400 transition-colors"
              >
                GOT IT
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
