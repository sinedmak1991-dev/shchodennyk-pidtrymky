import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Compass,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  variant?: 'sidebar' | 'glass';
}

type GuideTab = 'android' | 'ios';

export const PWAInstallButton: React.FC<Props> = ({ variant = 'sidebar' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [activeTab, setActiveTab] = useState<GuideTab>(() => (isIOS ? 'ios' : 'android'));

  useEffect(() => {
    if (!showGuideModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuideModal]);

  // Never show when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    // 1. Native install prompt on Android Chrome / Edge / Chromium when available
    if (isInstallable) {
      await install();
      return;
    }

    // 2. Fallback modal guide (iOS Safari, Telegram in-app browser, Android without prompt, etc.)
    setActiveTab(isIOS ? 'ios' : isAndroid ? 'android' : 'android');
    setShowGuideModal(true);
  };

  const buttonClasses =
    variant === 'glass'
      ? 'w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer'
      : 'w-full min-h-[40px] px-3 py-2 rounded-xl border border-accent/25 bg-accent-soft/70 hover:bg-accent-soft text-xs font-semibold text-accent-text inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';

  const installGuideModal =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              className="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl bg-surface border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent-text inline-flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="pwa-install-guide-title"
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug"
                    >
                      Встановити «Щоденник підтримки»
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Додайте ярлик на головний екран смартфона
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Закрити вікно"
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Platform Switcher Tabs */}
                <div
                  role="tablist"
                  aria-label="Оберіть платформу"
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-subtle border border-slate-200/80 dark:border-slate-800"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'android'}
                    onClick={() => setActiveTab('android')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'android'
                        ? 'bg-surface text-accent-text shadow-xs border border-slate-200/70 dark:border-slate-700/70'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Android (Chrome)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'ios'}
                    onClick={() => setActiveTab('ios')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'ios'
                        ? 'bg-surface text-accent-text shadow-xs border border-slate-200/70 dark:border-slate-700/70'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    iOS (Safari)
                  </button>
                </div>

                {/* Instructions Panel */}
                {activeTab === 'android' ? (
                  <div
                    role="tabpanel"
                    className="rounded-xl bg-surface-subtle/70 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-300"
                  >
                    <ol className="space-y-3">
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-surface border border-slate-200/80 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">1.</strong> Якщо
                          сторінка відкрита у вбудованому браузері (наприклад, Telegram), спочатку
                          натисніть меню <strong className="text-slate-900 dark:text-slate-100">⋮</strong> →{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            «Відкрити в браузері / Chrome»
                          </strong>
                          .
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-surface border border-slate-200/80 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                          <MoreVertical className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">2.</strong> У
                          Chrome натисніть меню{' '}
                          <strong className="text-slate-900 dark:text-slate-100">⋮</strong> у
                          правому верхньому куті.
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-surface border border-slate-200/80 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                          <PlusSquare className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">3.</strong> Оберіть{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            «Додати на головний екран»
                          </strong>{' '}
                          або{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            «Встановити додаток»
                          </strong>{' '}
                          та підтвердіть.
                        </span>
                      </li>
                    </ol>
                  </div>
                ) : (
                  <div
                    role="tabpanel"
                    className="rounded-xl bg-surface-subtle/70 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-300"
                  >
                    <ol className="space-y-3">
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-surface border border-slate-200/80 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                          <Compass className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">1.</strong>{' '}
                          Переконайтеся, що сайт відкрито саме в{' '}
                          <strong className="text-slate-900 dark:text-slate-100">Safari</strong>.
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-surface border border-slate-200/80 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                          <Share className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">2.</strong>{' '}
                          Натисніть кнопку{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            «Поділитися»
                          </strong>{' '}
                          (квадрат зі стрілкою вгору) внизу екрана.
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 w-7 h-7 rounded-lg bg-surface border border-slate-200/80 dark:border-slate-700 text-accent-text inline-flex items-center justify-center shrink-0">
                          <PlusSquare className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">3.</strong> Оберіть{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            «На початковий екран»
                          </strong>{' '}
                          →{' '}
                          <strong className="text-slate-900 dark:text-slate-100">«Додати»</strong>.
                        </span>
                      </li>
                    </ol>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Зрозуміло
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>Встановити додаток</span>
      </button>
      {installGuideModal}
    </>
  );
};
