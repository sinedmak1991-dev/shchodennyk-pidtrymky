import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  variant?: 'sidebar' | 'glass';
}

export const PWAInstallButton: React.FC<Props> = ({ variant = 'sidebar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  // Never show when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  // Show only when browser supports native install prompt (Android/Chromium) or on iOS Safari
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClasses =
    variant === 'glass'
      ? 'w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer'
      : 'w-full min-h-[40px] px-3 py-2 rounded-xl border border-accent/25 bg-accent-soft/70 hover:bg-accent-soft text-xs font-semibold text-accent-text inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';

  const iosGuideModal =
    showIOSGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-ios-guide-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-surface border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent-text inline-flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <div>
                    <h3
                      id="pwa-ios-guide-title"
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      Встановити на iPhone / iPad
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Додайте додаток на головний екран Safari
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Закрити підказку"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-surface-subtle border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <p className="font-medium text-slate-800 dark:text-slate-100">
                  Натисніть «Поділитися» внизу екрана → «На початковий екран».
                </p>
                <ol className="space-y-2.5">
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-surface border border-slate-200 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                      <Share className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      1. Натисніть кнопку <strong>«Поділитися»</strong> на нижній панелі Safari.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-surface border border-slate-200 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                      <PlusSquare className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      2. Оберіть <strong>«На початковий екран»</strong> та підтвердіть «Додати».
                    </span>
                  </li>
                </ol>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[40px] rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Зрозуміло
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>Встановити додаток</span>
      </button>
      {iosGuideModal}
    </>
  );
};
