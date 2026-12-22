import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DIFFICULTY_CATEGORY_OPTIONS, SUPPORT_LEVEL_OPTIONS } from '../data/constants';
import { generateSafeId } from '../services/journalService';
import type { StudentProfile } from '../types/journal';

interface Props {
  assistantId: string;
  assistantName: string;
  onClose: () => void;
  onCreate: (profile: StudentProfile) => Promise<void> | void;
}

export const AddStudentModal: React.FC<Props> = ({
  assistantId,
  assistantName,
  onClose,
  onCreate,
}) => {
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [grade, setGrade] = useState('1-А');
  const [classTeacher, setClassTeacher] = useState('');
  const [ircConclusionNumber, setIrcConclusionNumber] = useState('');
  const [ircConclusionDate, setIrcConclusionDate] = useState('');
  const [difficultyCategory, setDifficultyCategory] = useState(DIFFICULTY_CATEGORY_OPTIONS[3]);
  const [supportLevel, setSupportLevel] = useState(SUPPORT_LEVEL_OPTIONS[2]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        id: generateSafeId('stu'),
        assistantId,
        fullName: fullName.trim(),
        birthDate,
        grade: grade.trim() || '1-А',
        classTeacher: classTeacher.trim(),
        assistantName,
        ircConclusionNumber: ircConclusionNumber.trim(),
        ircConclusionDate,
        difficultyCategory: difficultyCategory.trim(),
        supportLevel,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Не вдалося створити картку учня. Перевірте підключення і спробуйте ще раз.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-student-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl"
      >
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <h2 id="add-student-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Додати картку учня з ООП
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Закрити"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200"
            >
              {error}
            </div>
          )}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              ПІБ або псевдонім учня
            </span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Напр. Артем Ш. або Учень №1"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Для додаткової конфіденційності можете використовувати скорочені імена або псевдоніми — наприклад, Артем Ш. або Учень №1.
            </p>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Клас</span>
              <input
                type="text"
                required
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="2-А"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Дата народження</span>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Необов’язкове поле. За бажанням школи його можна залишати порожнім.
              </p>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Класний керівник
            </span>
            <input
              type="text"
              value={classTeacher}
              onChange={(e) => setClassTeacher(e.target.value)}
              placeholder="ПІБ класного керівника"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">№ висновку ІРЦ</span>
                <input
                  type="text"
                  value={ircConclusionNumber}
                  onChange={(e) => setIrcConclusionNumber(e.target.value)}
                  placeholder="ІРЦ № ... або код"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Дата висновку ІРЦ</span>
                <input
                  type="date"
                  value={ircConclusionDate}
                  onChange={(e) => setIrcConclusionDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Необов’язкове поле. За бажанням школи його можна залишати порожнім або вказувати лише код.
            </p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Категорія труднощів
            </span>
            <input
              type="text"
              value={difficultyCategory}
              onChange={(e) => setDifficultyCategory(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Рівень підтримки
            </span>
            <select
              value={supportLevel}
              onChange={(e) => setSupportLevel(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
            >
              {SUPPORT_LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>

          <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {submitting ? 'Створення...' : 'Створити картку'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
