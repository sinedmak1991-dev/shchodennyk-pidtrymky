import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, BookHeart, BookOpen, Laptop, X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const PAPER_AUTHORS = [
  {
    name: 'Синявська А. О.',
    role: 'завідувач обласного ресурсного центру підтримки інклюзивної освіти ХОІППО імені Анатолія Назаренка.',
  },
  {
    name: 'Козьмін В. А.',
    role: 'заступник директора з навчально-виховної роботи в початкових класах, учитель-методист.',
  },
  {
    name: 'Ващук Т. І.',
    role: 'асистент учителя.',
  },
  {
    name: 'Герасимович А. Б.',
    role: 'учитель початкових класів.',
  },
] as const;

const REVIEWERS = [
  {
    name: 'Гулеватий А. А.',
    role: 'завідувач кафедри Хмельницького обласного інституту післядипломної педагогічної освіти імені Анатолія Назаренка, кандидат психологічних наук, доцент.',
  },
  {
    name: 'Рибак О. А.',
    role: 'директор Хмельницького інклюзивно-ресурсного центру № 1, кандидатка педагогічних наук.',
  },
] as const;

export const AboutProjectModal: React.FC<Props> = ({ onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-project-title"
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-xl bg-[var(--accent)] text-white inline-flex items-center justify-center shrink-0 shadow-xs"
            >
              <BookHeart className="w-[19px] h-[19px] stroke-[2.2]" />
            </span>
            <div className="min-w-0">
              <h2
                id="about-project-title"
                className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug"
              >
                Щоденник підтримки
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                Цифровий інструмент асистента вчителя інклюзивного навчання
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-5 sm:px-6 py-4 overflow-y-auto space-y-3.5 text-xs sm:text-[13px] leading-relaxed">
          {/* 1. Compilers of Paper Journal */}
          <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <h3 className="text-xs font-semibold uppercase tracking-wider">
                Укладачі паперового журналу
              </h3>
            </div>
            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
              {PAPER_AUTHORS.map((author) => (
                <li key={author.name} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                  />
                  <span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {author.name}
                    </span>
                    , {author.role}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* 2. Reviewers */}
          <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Award className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <h3 className="text-xs font-semibold uppercase tracking-wider">
                Рецензенти
              </h3>
            </div>
            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
              {REVIEWERS.map((reviewer) => (
                <li key={reviewer.name} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                  />
                  <span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {reviewer.name}
                    </span>
                    , {reviewer.role}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* 3. Author of Digital Version */}
          <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Laptop className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <h3 className="text-xs font-semibold uppercase tracking-wider">
                Автор електронної версії (вебдодатку)
              </h3>
            </div>
            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-[7px] w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                />
                <span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Денис Маковський
                  </span>
                  , директор КЗЗСО «Гімназія № 30 Хмельницької міської ради», доктор філософії в
                  галузі освіти.
                </span>
              </li>
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 flex items-center justify-between gap-3 shrink-0">
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            v1.0 · 2026
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
