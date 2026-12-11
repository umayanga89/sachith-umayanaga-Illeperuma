import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  t: Translations;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        data-testid="pwa-install-button"
        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#141619] hover:text-white text-[#141619] border border-[#E2E4E8] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isInstallable ? (
          <Download className="w-4 h-4 text-[#E5481B]" aria-hidden="true" />
        ) : (
          <Smartphone className="w-4 h-4 text-[#E5481B]" aria-hidden="true" />
        )}
        <span>{isIOS ? t.installOnIOS : t.installAppButton}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-[#E2E4E8] shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h2
                id="pwa-install-title"
                className="font-display font-bold text-lg text-[#141619]"
              >
                {t.installGuideTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.closeDialog}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#F3F3EF] text-[#6B7280] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#374151] leading-relaxed">
              {isIOS ? (
                <>
                  <p>{t.installGuideIosStep1}</p>
                  <p>{t.installGuideIosStep2}</p>
                </>
              ) : (
                <>
                  <p>{t.installGuideAndroidStep1}</p>
                  <p>{t.installGuideAndroidStep2}</p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#141619] hover:bg-[#272B33] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.closeDialog}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
