import React, { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, RotateCcw, Sun } from 'lucide-react';
import {
  ACCENT_OPTIONS,
  DEFAULT_SCALE,
  FONT_OPTIONS,
  SCALE_OPTIONS,
  type AccentKey,
  type FontKey,
  type ScaleKey,
  type ThemeMode,
} from '../data/theme';

interface Props {
  themeMode: ThemeMode;
  accent: AccentKey;
  font: FontKey;
  scale: ScaleKey;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeAccent: (accent: AccentKey) => void;
  onChangeFont: (font: FontKey) => void;
  onChangeScale: (scale: ScaleKey) => void;
  variant?: 'default' | 'glass';
}

export const ThemeAppearancePanel: React.FC<Props> = ({
  themeMode,
  accent,
  font,
  scale,
  onChangeThemeMode,
  onChangeAccent,
  onChangeFont,
  onChangeScale,
  variant = 'default',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeAccentOption =
    ACCENT_OPTIONS.find((item) => item.key === accent) || ACCENT_OPTIONS[0];

  const triggerClassName =
    variant === 'glass'
      ? open
        ? 'border-white/55 bg-white/28 text-white backdrop-blur-md shadow-sm'
        : 'border-white/30 bg-white/14 text-white/95 hover:bg-white/24 hover:border-white/45 backdrop-blur-md'
      : open
      ? 'border-accent-border bg-accent-soft text-accent-text'
      : 'border-slate-200/80 dark:border-slate-800 bg-surface/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';

  return (
    <div ref={containerRef} className="relative print:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Оформлення та тема"
        aria-label="Оформлення та тема"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${triggerClassName}`}
      >
        <Palette className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Налаштування оформлення та теми"
          className="absolute right-0 top-full mt-2 z-50 w-[min(284px,calc(100vw-24px))] max-h-[calc(100vh-84px)] overflow-y-auto rounded-2xl bg-surface border border-slate-200/80 dark:border-slate-800 shadow-lg shadow-slate-900/10 dark:shadow-slate-950/50 p-3.5 space-y-3.5"
        >
          {/* Theme Mode Section */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Режим теми
            </div>
            <div
              role="group"
              aria-label="Режим теми"
              className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-subtle border border-slate-200/70 dark:border-slate-800"
            >
              <button
                type="button"
                onClick={() => onChangeThemeMode('light')}
                aria-pressed={themeMode === 'light'}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  themeMode === 'light'
                    ? 'bg-surface text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5 shrink-0" />
                Світла
              </button>
              <button
                type="button"
                onClick={() => onChangeThemeMode('dark')}
                aria-pressed={themeMode === 'dark'}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  themeMode === 'dark'
                    ? 'bg-surface text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Moon className="w-3.5 h-3.5 shrink-0" />
                Темна
              </button>
            </div>
          </div>

          {/* Accent Color Swatches Section */}
          <div className="space-y-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Акцентний колір
              </span>
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {activeAccentOption.label}
              </span>
            </div>
            <div
              role="group"
              aria-label="Акцентний колір"
              className="flex items-center justify-between gap-2 px-0.5 pt-0.5"
            >
              {ACCENT_OPTIONS.map((option) => {
                const isSelected = accent === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    title={option.label}
                    aria-label={`Акцентний колір: ${option.label}`}
                    aria-pressed={isSelected}
                    onClick={() => onChangeAccent(option.key)}
                    style={{ backgroundColor: option.swatch }}
                    className={`w-[30px] h-[30px] rounded-full inline-flex items-center justify-center transition-transform duration-150 cursor-pointer shrink-0 ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-300 ring-offset-[var(--bg-surface)] scale-105'
                        : 'opacity-85 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[2.75]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Family Switcher Section */}
          <div className="space-y-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Шрифт
            </div>
            <div
              role="group"
              aria-label="Вибір шрифту"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-subtle border border-slate-200/70 dark:border-slate-800"
            >
              {FONT_OPTIONS.map((option) => {
                const isSelected = font === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onChangeFont(option.key)}
                    aria-pressed={isSelected}
                    style={{ fontFamily: option.family }}
                    className={`min-h-[34px] px-1.5 py-1 rounded-lg text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-surface text-accent-text font-semibold shadow-xs'
                        : 'font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interface Scale Section */}
          <div className="space-y-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Масштаб інтерфейсу
              </span>
              {scale !== DEFAULT_SCALE ? (
                <button
                  type="button"
                  onClick={() => onChangeScale(DEFAULT_SCALE)}
                  title="Скинути масштаб до 100%"
                  className="text-[11px] font-medium text-accent-text hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  100%
                </button>
              ) : (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  100%
                </span>
              )}
            </div>
            <div
              role="group"
              aria-label="Масштаб інтерфейсу"
              className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-surface-subtle border border-slate-200/70 dark:border-slate-800"
            >
              {SCALE_OPTIONS.map((option) => {
                const isSelected = scale === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onChangeScale(option.key)}
                    aria-pressed={isSelected}
                    title={`Масштаб ${option.label}`}
                    className={`min-h-[34px] px-1 py-1 rounded-lg text-[12px] tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-surface text-accent-text font-semibold shadow-xs'
                        : 'font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
