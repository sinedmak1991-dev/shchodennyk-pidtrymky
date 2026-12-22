import React, { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import {
  ACADEMIC_MONTHS,
  ATTENDANCE_STATUS_META,
  getSemesterFromDate,
} from '../../data/constants';
import { computeAttendanceStats } from '../../services/journalService';
import type { AttendanceRecord, AttendanceStatus } from '../../types/journal';

interface Props {
  studentName: string;
  attendance: Record<string, AttendanceRecord>;
  readOnly: boolean;
  onSaveRecord: (record: AttendanceRecord) => Promise<void> | void;
}

const WEEKDAY_HEADERS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

function getDefaultWeekdayInMonth(year: number, monthIndex: number): string {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const dow = new Date(year, monthIndex, day).getDay();
    if (dow !== 0 && dow !== 6) {
      const mm = String(monthIndex + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return `${year}-${mm}-${dd}`;
    }
  }
  const mm = String(monthIndex + 1).padStart(2, '0');
  return `${year}-${mm}-01`;
}

export const AttendanceSection: React.FC<Props> = ({
  studentName,
  attendance,
  readOnly,
  onSaveRecord,
}) => {
  const [semester, setSemester] = useState<1 | 2>(1);
  const semesterMonths = useMemo(
    () => ACADEMIC_MONTHS.filter((m) => m.semester === semester),
    [semester]
  );
  const [monthKey, setMonthKey] = useState<string>('2026-12');
  const activeMonth =
    semesterMonths.find((m) => m.key === monthKey) || semesterMonths[semesterMonths.length - 1];

  const [selectedDate, setSelectedDate] = useState<string>('2026-12-18');
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [missedLessons, setMissedLessons] = useState<number>(0);
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Sync editor inputs whenever active student's attendance or selectedDate changes
  useEffect(() => {
    const rec = attendance[selectedDate];
    setStatus(rec?.status || 'present');
    setMissedLessons(rec?.missedLessons ?? 0);
    setNote(rec?.note || '');
    setSavedMsg(null);
  }, [attendance, selectedDate]);

  // Keep selectedDate aligned with the currently displayed month when user switches month/semester
  useEffect(() => {
    if (!selectedDate.startsWith(activeMonth.key)) {
      const monthDates = Object.keys(attendance)
        .filter((d) => d.startsWith(activeMonth.key))
        .sort((a, b) => b.localeCompare(a));
      setSelectedDate(
        monthDates[0] || getDefaultWeekdayInMonth(activeMonth.year, activeMonth.monthIndex)
      );
    }
  }, [activeMonth, attendance, selectedDate]);

  const stats = useMemo(() => computeAttendanceStats(attendance), [attendance]);
  const currentStats = semester === 1 ? stats.sem1 : stats.sem2;

  const calendarCells = useMemo(() => {
    const firstDay = new Date(activeMonth.year, activeMonth.monthIndex, 1);
    const daysInMonth = new Date(activeMonth.year, activeMonth.monthIndex + 1, 0).getDate();
    // Monday = 0, Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: ({ dateStr: string; day: number; isWeekend: boolean } | null)[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(activeMonth.monthIndex + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const dateStr = `${activeMonth.year}-${mm}-${dd}`;
      const dow = new Date(activeMonth.year, activeMonth.monthIndex, day).getDay();
      cells.push({ dateStr, day, isWeekend: dow === 0 || dow === 6 });
    }
    return cells;
  }, [activeMonth]);

  const selectCalendarDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    const rec = attendance[dateStr];
    setStatus(rec?.status || 'present');
    setMissedLessons(rec?.missedLessons ?? 0);
    setNote(rec?.note || '');
    setSavedMsg(null);
  };

  const handleStatusChange = (nextStatus: AttendanceStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'present') {
      setMissedLessons(0);
    } else if (nextStatus === 'partial' && missedLessons === 0) {
      setMissedLessons(1);
    } else if (nextStatus.startsWith('absent') && missedLessons === 0) {
      setMissedLessons(5);
    }
  };

  const handleSave = async () => {
    if (readOnly || saving) return;
    setSaving(true);
    try {
      await onSaveRecord({
        date: selectedDate,
        semester: getSemesterFromDate(selectedDate),
        status,
        missedLessons: status === 'present' ? 0 : Math.max(0, Math.min(12, missedLessons)),
        note: note.trim(),
      });
      setSavedMsg(`Збережено за ${selectedDate}`);
    } catch {
      // Error surfaced via App cloudError banner
    } finally {
      setSaving(false);
    }
  };

  const monthRecords = useMemo(() => {
    return Object.values(attendance)
      .filter((r) => r.date.startsWith(activeMonth.key))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [attendance, activeMonth]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {studentName}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Облік відвідування уроків
          </h1>
        </div>

        {/* Semester Switcher */}
        <div className="inline-flex p-1 bg-surface-subtle border border-slate-200/70 dark:border-slate-800 rounded-xl self-start">
          {([1, 2] as const).map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => {
                setSemester(sem);
                const firstM = ACADEMIC_MONTHS.find((m) => m.semester === sem);
                if (firstM) setMonthKey(firstM.key);
              }}
              className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                semester === sem
                  ? 'bg-surface text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {sem === 1 ? 'І семестр' : 'ІІ семестр'}
            </button>
          ))}
        </div>
      </div>

      {/* Automatic Semester Counters (Clean Hairline Metric Strip) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="text-xs text-slate-500 dark:text-slate-400">Присутність ({semester === 1 ? 'І' : 'ІІ'} сем.)</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
            {currentStats.presentDays} <span className="text-xs font-sans font-normal text-slate-500">днів</span>
          </div>
        </div>
        <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="text-xs text-slate-500 dark:text-slate-400">Пропущено днів ({semester === 1 ? 'І' : 'ІІ'} сем.)</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-rose-700 dark:text-rose-400">
            {currentStats.absentDays} <span className="text-xs font-sans font-normal text-slate-500">днів</span>
          </div>
        </div>
        <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="text-xs text-slate-500 dark:text-slate-400">Пропущено уроків ({semester === 1 ? 'І' : 'ІІ'} сем.)</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {currentStats.missedLessons} <span className="text-xs font-sans font-normal text-slate-500">уроків</span>
          </div>
        </div>
        <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="text-xs text-slate-500 dark:text-slate-400">Усього за рік (пропуски)</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {stats.sem1.absentDays + stats.sem2.absentDays} дн.{' '}
            <span className="text-sm font-normal text-slate-500">
              / {stats.sem1.missedLessons + stats.sem2.missedLessons} ур.
            </span>
          </div>
        </div>
      </div>

      {/* Month Selector */}
      <div className="flex flex-wrap gap-2">
        {semesterMonths.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMonthKey(m.key)}
            className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
              activeMonth.key === m.key
                ? 'bg-accent border-accent text-white'
                : 'bg-surface border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Calendar + Day Editor Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {activeMonth.label}
            </h2>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              П — присутній · Ч — частково · Х — хвороба · С — сімейні · Н — інше
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((h, i) => (
              <div
                key={h}
                className={`text-xs font-semibold py-1.5 ${
                  i >= 5 ? 'text-slate-400 dark:text-slate-600' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {h}
              </div>
            ))}
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="min-h-[48px]" />;
              }
              const rec = attendance[cell.dateStr];
              const meta = rec ? ATTENDANCE_STATUS_META[rec.status] : null;
              const isSelected = selectedDate === cell.dateStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  disabled={cell.isWeekend}
                  onClick={() => selectCalendarDay(cell.dateStr)}
                  className={`min-h-[52px] rounded-xl border p-1.5 flex flex-col items-center justify-center transition-colors ${
                    cell.isWeekend
                      ? 'border-transparent bg-surface-subtle/60 text-slate-400 dark:text-slate-600 cursor-default'
                      : isSelected
                        ? 'border-accent ring-2 ring-accent/25 bg-accent-soft cursor-pointer'
                        : meta
                          ? `${meta.colorClass} cursor-pointer`
                          : 'border-slate-200/80 dark:border-slate-800 bg-surface hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                  }`}
                >
                  <span className="text-xs font-mono-num font-medium text-slate-800 dark:text-slate-200">
                    {cell.day}
                  </span>
                  {meta && (
                    <span className={`text-[11px] font-bold mt-0.5 ${meta.textClass}`}>
                      {meta.short}
                      {rec.missedLessons > 0 ? `(${rec.missedLessons})` : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details / Editor */}
        <div className="lg:col-span-5 bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">Обрана дата</div>
            <div className="text-lg font-bold font-mono-num text-slate-900 dark:text-slate-100">
              {selectedDate}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Статус відвідування
            </div>
            <div className="grid grid-cols-1 gap-2">
              {(Object.keys(ATTENDANCE_STATUS_META) as AttendanceStatus[]).map((key) => {
                const meta = ATTENDANCE_STATUS_META[key];
                const active = status === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={readOnly}
                    onClick={() => handleStatusChange(key)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-sm flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-accent border-accent text-white font-medium'
                        : 'bg-surface border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    } ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <span>{meta.label}</span>
                    <span className="font-mono-num text-xs opacity-80">{meta.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {status !== 'present' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Кількість пропущених уроків (0–12)
              </span>
              <input
                type="number"
                min={0}
                max={12}
                disabled={readOnly}
                value={missedLessons}
                onChange={(e) => {
                  const parsed = Number(e.target.value);
                  setMissedLessons(Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(12, parsed)));
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Примітка (довідка, заява батьків тощо)
            </span>
            <input
              type="text"
              disabled={readOnly}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Наприклад: медична довідка надана"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          {!readOnly && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Збереження...' : 'Зберегти відмітку'}
            </button>
          )}

          {savedMsg && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{savedMsg}</p>
          )}
        </div>
      </div>

      {/* Monthly Log Table */}
      {monthRecords.length > 0 && (
        <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <h2 className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            Записи за {activeMonth.label}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Дата</th>
                  <th className="py-3 px-4 font-medium">Статус</th>
                  <th className="py-3 px-4 font-medium text-right">Пропущено уроків</th>
                  <th className="py-3 px-4 font-medium">Примітка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthRecords.map((rec) => (
                  <tr key={rec.date} className="hover:bg-surface-subtle/50 transition-colors">
                    <td className="py-3 px-4 font-mono-num text-slate-900 dark:text-slate-100">
                      {rec.date}
                    </td>
                    <td className={`py-3 px-4 font-medium ${ATTENDANCE_STATUS_META[rec.status]?.textClass || ''}`}>
                      {ATTENDANCE_STATUS_META[rec.status]?.label || rec.status}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                      {rec.missedLessons}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {rec.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
