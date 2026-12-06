import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Button } from '../primitives/Button';

export interface PWAInstallButtonProps {
  collapsed?: boolean;
  onDarkSidebar?: boolean;
}

export function PWAInstallButton({
  collapsed = false,
  onDarkSidebar = true,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Automatically hide once running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    // On iOS Safari or desktop browsers where beforeinstallprompt hasn't fired yet, show clear Android/iOS install guide
    setShowGuideModal(true);
  };

  const buttonStyles = onDarkSidebar
    ? 'w-full min-h-[36px] rounded-[11px] px-3 flex items-center gap-2.5 text-[12.5px] font-medium bg-white/[0.08] text-[#D1FAE5] border border-white/[0.12] hover:bg-white/[0.14] hover:text-white transition-all cursor-pointer'
    : 'w-full min-h-[38px] rounded-[11px] px-3 flex items-center gap-2.5 text-[12.5px] font-medium bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] hover:bg-[#D1FAE5] hover:border-[#6EE7B7] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] transition-all cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={collapsed ? 'Install App (Android / iOS)' : undefined}
        className={`${buttonStyles} ${collapsed ? 'justify-center px-0' : ''}`}
      >
        <Download
          className={`w-3.5 h-3.5 shrink-0 ${onDarkSidebar ? 'text-[#6EE7B7]' : 'text-[#059669]'}`}
          aria-hidden="true"
        />
        {!collapsed && <span className="truncate">Install App (Android / iOS)</span>}
      </button>

      {showGuideModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[3px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
          >
            <div className="w-full max-w-md rounded-[18px] bg-white/95 backdrop-blur-xl border border-white/80 ring-1 ring-slate-900/[0.06] shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-[10px] bg-[#ECFDF5] text-[#059669]">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="pwa-install-guide-title"
                      className="font-display text-base font-semibold text-[#0F172A]"
                    >
                      Install {BRAND.name} App
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Works like a native app on Android &amp; iOS
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Close install guide"
                  className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs text-[#334155]">
                <div className="rounded-[12px] border border-[#E2E8F0] p-3.5 space-y-1.5 bg-[#F8FAFC]">
                  <p className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                    <span>iPhone &amp; iPad (Safari){isIOS ? ' · Detected' : ''}</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                    <li>
                      Open this link in <strong>Safari</strong> on your iPhone or iPad.
                    </li>
                    <li>
                      Tap the <strong>Share</strong> icon in the bottom toolbar.
                    </li>
                    <li>
                      Scroll down and select <strong>Add to Home Screen</strong>, then tap{' '}
                      <strong>Add</strong>.
                    </li>
                  </ol>
                </div>

                <div className="rounded-[12px] border border-[#E2E8F0] p-3.5 space-y-1.5 bg-[#F8FAFC]">
                  <p className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                    <span>Android (Chrome / Edge)</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                    <li>
                      Open in <strong>Google Chrome</strong> on Android.
                    </li>
                    <li>
                      Tap the <strong>⋮ menu</strong> in the top-right corner.
                    </li>
                    <li>
                      Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </li>
                  </ol>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => setShowGuideModal(false)}
                >
                  Got It
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
