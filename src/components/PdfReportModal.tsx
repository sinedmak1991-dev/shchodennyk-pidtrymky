import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, FileText, Loader2, X } from 'lucide-react';
import type { StudentJournalBundle } from '../types/journal';
import {
  buildPeriodLabel,
  filterDiaryDaysInPeriod,
  formatDateDotUa,
  getDefaultSemesterForDate,
  getMonthRange,
  getSemesterRange,
  getWeekRange,
  type PdfPeriodType,
  type PdfReportPeriod,
} from '../utils/pdfReportPeriod';

interface Props {
  student: StudentJournalBundle;
  initialDate: string;
  exporting: boolean;
  onClose: () => void;
  onGenerate: (period: PdfReportPeriod) => Promise<void> | void;
}

const PERIOD_OPTIONS: { id: PdfPeriodType; title: string; subtitle: string }[] = [
  { id: 'day', title: 'За день', subtitle: 'Обрана дата у щоденнику' },
  { id: 'week', title: 'За тиждень', subtitle: 'Поточний тиждень (Пн–Нд)' },
  { id: 'month', title: 'За місяць', subtitle: 'Повний календарний місяць' },
  { id: 'semester', title: 'За семестр', subtitle: 'І або ІІ семестр / власний діапазон' },
];

export const PdfReportModal: React.FC<Props> = ({
  student,
  initialDate,
  exporting,
  onClose,
  onGenerate,
}) => {
  const safeInitialDate = initialDate || new Date().toISOString().slice(0, 10);
  const defaultSem = getDefaultSemesterForDate(safeInitialDate);
  const defaultSemRange = getSemesterRange(defaultSem.semester, defaultSem.academicStartYear);

  const [periodType, setPeriodType] = useState<PdfPeriodType>('week');
  const [dayDate, setDayDate] = useState<string>(safeInitialDate);
  const [weekRefDate, setWeekRefDate] = useState<string>(safeInitialDate);
  const [monthValue, setMonthValue] = useState<string>(safeInitialDate.slice(0, 7));
  const [semesterPreset, setSemesterPreset] = useState<1 | 2 | 'custom'>(defaultSem.semester);
  const [academicStartYear] = useState<number>(defaultSem.academicStartYear);
  const [semesterStart, setSemesterStart] = useState<string>(defaultSemRange.startDate);
  const [semesterEnd, setSemesterEnd] = useState<string>(defaultSemRange.endDate);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !exporting) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [exporting, onClose]);

  const resolvedPeriod: PdfReportPeriod = useMemo(() => {
    if (periodType === 'day') {
      const d = dayDate || safeInitialDate;
      return {
        type: 'day',
        startDate: d,
        endDate: d,
        label: buildPeriodLabel('day', d, d),
      };
    }
    if (periodType === 'week') {
      const range = getWeekRange(weekRefDate || safeInitialDate);
      return {
        type: 'week',
        startDate: range.startDate,
        endDate: range.endDate,
        label: buildPeriodLabel('week', range.startDate, range.endDate),
      };
    }
    if (periodType === 'month') {
      const range = getMonthRange(monthValue || safeInitialDate.slice(0, 7));
      return {
        type: 'month',
        startDate: range.startDate,
        endDate: range.endDate,
        label: buildPeriodLabel('month', range.startDate, range.endDate),
      };
    }
    const start = semesterStart || defaultSemRange.startDate;
    const end = semesterEnd || defaultSemRange.endDate;
    const normalizedStart = start <= end ? start : end;
    const normalizedEnd = start <= end ? end : start;
    return {
      type: 'semester',
      startDate: normalizedStart,
      endDate: normalizedEnd,
      label: buildPeriodLabel('semester', normalizedStart, normalizedEnd, semesterPreset),
    };
  }, [
    periodType,
    dayDate,
    weekRefDate,
    monthValue,
    semesterStart,
    semesterEnd,
    semesterPreset,
    safeInitialDate,
    defaultSemRange.startDate,
    defaultSemRange.endDate,
  ]);

  const matchedDaysCount = useMemo(
    () =>
      filterDiaryDaysInPeriod(
        student.diary,
        resolvedPeriod.startDate,
        resolvedPeriod.endDate
      ).length,
    [student.diary, resolvedPeriod.startDate, resolvedPeriod.endDate]
  );

  const selectSemesterPreset = (sem: 1 | 2) => {
    setSemesterPreset(sem);
    const range = getSemesterRange(sem, academicStartYear);
    setSemesterStart(range.startDate);
    setSemesterEnd(range.endDate);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (exporting) return;
    void onGenerate(resolvedPeriod);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-report-modal-title"
      onClick={() => {
        if (!exporting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent-text inline-flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="pdf-report-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                Звіт PDF
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {student.profile.fullName}
                {student.profile.grade ? ` · ${student.profile.grade} клас` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            aria-label="Закрити вікно"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-surface-subtle disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Оберіть період звіту
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PERIOD_OPTIONS.map((opt) => {
                const active = periodType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={exporting}
                    onClick={() => setPeriodType(opt.id)}
                    className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-accent-soft border-accent-border text-accent-text shadow-xs'
                        : 'bg-surface-subtle/60 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-surface-subtle hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`text-sm font-semibold ${
                        active ? 'text-accent-text' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {opt.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {opt.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Refinement Controls */}
          <div className="p-3.5 rounded-xl bg-surface-subtle/70 border border-slate-200/70 dark:border-slate-800 space-y-3">
            {periodType === 'day' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Дата спостережень
                </span>
                <input
                  type="date"
                  value={dayDate}
                  disabled={exporting}
                  onChange={(e) => e.target.value && setDayDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </label>
            )}

            {periodType === 'week' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Опорна дата тижня ({formatDateDotUa(resolvedPeriod.startDate)} –{' '}
                  {formatDateDotUa(resolvedPeriod.endDate)})
                </span>
                <input
                  type="date"
                  value={weekRefDate}
                  disabled={exporting}
                  onChange={(e) => e.target.value && setWeekRefDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </label>
            )}

            {periodType === 'month' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Календарний місяць
                </span>
                <input
                  type="month"
                  value={monthValue}
                  disabled={exporting}
                  onChange={(e) => e.target.value && setMonthValue(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface text-sm font-mono-num text-slate-900 dark:text-slate-100"
                />
              </label>
            )}

            {periodType === 'semester' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => selectSemesterPreset(1)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      semesterPreset === 1
                        ? 'bg-accent text-white border-transparent'
                        : 'bg-surface border-slate-200/90 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-surface-subtle'
                    }`}
                  >
                    І семестр (01.09 – 31.12)
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => selectSemesterPreset(2)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      semesterPreset === 2
                        ? 'bg-accent text-white border-transparent'
                        : 'bg-surface border-slate-200/90 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-surface-subtle'
                    }`}
                  >
                    ІІ семестр (01.01 – 31.05)
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Початок періоду
                    </span>
                    <input
                      type="date"
                      value={semesterStart}
                      disabled={exporting}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSemesterStart(e.target.value);
                          setSemesterPreset('custom');
                        }
                      }}
                      className="w-full min-h-[38px] px-2.5 py-1 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Кінець періоду
                    </span>
                    <input
                      type="date"
                      value={semesterEnd}
                      disabled={exporting}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSemesterEnd(e.target.value);
                          setSemesterPreset('custom');
                        }
                      }}
                      className="w-full min-h-[38px] px-2.5 py-1 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Period Summary Preview */}
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 min-w-0 truncate">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium">{resolvedPeriod.label}</span>
              </span>
              <span
                className={`font-mono-num font-semibold shrink-0 ${
                  matchedDaysCount > 0
                    ? 'text-accent-text'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {matchedDaysCount > 0 ? `Днів: ${matchedDaysCount}` : 'Немає записів'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={exporting}
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle disabled:opacity-50 transition-colors cursor-pointer"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={exporting}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-75 transition-colors cursor-pointer"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Формування…
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Сформувати PDF
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
