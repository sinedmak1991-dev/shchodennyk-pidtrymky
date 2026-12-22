import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SOCIAL_EMOTIONAL_CATEGORIES } from '../../data/constants';
import type { SkillLevel, SocialEmotionalRatings } from '../../types/journal';

interface Props {
  studentName: string;
  ratings: SocialEmotionalRatings;
  readOnly: boolean;
  onChangeRatings: (next: SocialEmotionalRatings) => Promise<void> | void;
}

const LEVELS: { value: SkillLevel; label: string; activeClass: string }[] = [
  {
    value: 'mastered',
    label: 'Засвоєна',
    activeClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500',
  },
  {
    value: 'partial',
    label: 'Частково засвоєна',
    activeClass:
      'bg-amber-600 text-white border-amber-600 dark:bg-amber-600 dark:border-amber-500',
  },
  {
    value: 'not_mastered',
    label: 'Не засвоєна',
    activeClass:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-600 dark:border-rose-500',
  },
];

export const SocialEmotionalSection: React.FC<Props> = ({
  studentName,
  ratings,
  readOnly,
  onChangeRatings,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const summary = useMemo(() => {
    let mastered = 0;
    let partial = 0;
    let notMastered = 0;
    let total = 0;

    SOCIAL_EMOTIONAL_CATEGORIES.forEach((cat) => {
      cat.skills.forEach((skill) => {
        total += 1;
        const val = ratings[skill.id];
        if (val === 'mastered') mastered += 1;
        else if (val === 'partial') partial += 1;
        else if (val === 'not_mastered') notMastered += 1;
      });
    });

    return { mastered, partial, notMastered, total };
  }, [ratings]);

  const handleSelect = async (skillId: string, level: SkillLevel) => {
    if (readOnly) return;
    const next: SocialEmotionalRatings = {
      ...ratings,
      [skillId]: ratings[skillId] === level ? '' : level,
    };
    try {
      await onChangeRatings(next);
      setSavedNotice(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setSavedNotice(false), 1800);
    } catch {
      // Error surfaced via App cloudError banner
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {studentName}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Соціально-емоційний розвиток
          </h1>
          <div className="text-sm text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-num">
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              Засвоєно: {summary.mastered}/{summary.total}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 dark:text-amber-400 font-medium">
              Частково: {summary.partial}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-700 dark:text-rose-400 font-medium">
              Не засвоєно: {summary.notMastered}
            </span>
          </div>
        </div>

        {savedNotice && (
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Зміни збережено
          </span>
        )}
      </div>

      {/* 3 Categories */}
      <div className="space-y-6">
        {SOCIAL_EMOTIONAL_CATEGORIES.map((category, idx) => (
          <div
            key={category.id}
            className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none"
          >
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                {idx + 1}. {category.title}
              </h2>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {category.skills.map((skill) => {
                const current = ratings[skill.id] || '';
                return (
                  <div
                    key={skill.id}
                    className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <span className="text-sm text-slate-800 dark:text-slate-200 leading-snug">
                      {skill.label}
                    </span>

                    <div
                      className="grid grid-cols-3 gap-1.5 shrink-0 lg:w-[410px]"
                      role="radiogroup"
                      aria-label={skill.label}
                    >
                      {LEVELS.map((lvl) => {
                        const isSelected = current === lvl.value;
                        return (
                          <button
                            key={lvl.value}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={readOnly}
                            onClick={() => handleSelect(skill.id, lvl.value)}
                            className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors text-center ${
                              isSelected
                                ? lvl.activeClass
                                : 'bg-surface-subtle/50 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                            } ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}
                          >
                            {lvl.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
