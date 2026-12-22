import React, { useEffect } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import type { StudentJournalBundle } from '../types/journal';

interface Props {
  student: StudentJournalBundle;
  deleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}

export const DeleteStudentModal: React.FC<Props> = ({
  student,
  deleting,
  error,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        onCancel();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [deleting, onCancel]);

  const studentLabel = student.profile.fullName?.trim() || 'Учень';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-student-modal-title"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <h2
              id="delete-student-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              Видалити картку учня
            </h2>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            aria-label="Закрити вікно"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-surface-subtle disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Ви впевнені, що хочете видалити картку учня{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {studentLabel}
            </span>
            ? Усі пов’язані дані можуть стати недоступними.
          </p>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 leading-relaxed"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={deleting}
              onClick={onCancel}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle disabled:opacity-50 transition-colors cursor-pointer"
            >
              Скасувати
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void onConfirm()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-70 transition-colors cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Видалення...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Видалити
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
