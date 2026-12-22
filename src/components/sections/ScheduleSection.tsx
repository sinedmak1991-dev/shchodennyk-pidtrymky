import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { ADAPTATION_LABELS, WEEKDAYS } from '../../data/constants';
import type { DayKey, ScheduleLessonSlot, WeeklySchedule } from '../../types/journal';

interface Props {
  studentName: string;
  schedule: WeeklySchedule;
  readOnly: boolean;
  onSaveDay: (dayKey: DayKey, lessons: Record<number, ScheduleLessonSlot>) => Promise<void> | void;
}

const MAX_LESSONS_PER_DAY = 12;

function isSlotPopulated(slot?: ScheduleLessonSlot): boolean {
  if (!slot) return false;
  return Boolean(
    slot.subject.trim() || slot.teacher.trim() || (slot.adaptationType && slot.adaptationType !== 'none')
  );
}

function dayMapToOrderedList(dayMap?: Record<number, ScheduleLessonSlot>): ScheduleLessonSlot[] {
  if (!dayMap) return [];
  const sortedKeys = Object.keys(dayMap)
    .map(Number)
    .filter((n) => !Number.isNaN(n) && n > 0)
    .sort((a, b) => a - b);

  const list: ScheduleLessonSlot[] = [];
  for (const key of sortedKeys) {
    const slot = dayMap[key];
    if (isSlotPopulated(slot)) {
      list.push({
        subject: slot.subject || '',
        teacher: slot.teacher || '',
        adaptationType: slot.adaptationType || 'none',
      });
    }
  }
  return list;
}

function scheduleToDraftLists(schedule: WeeklySchedule): Record<DayKey, ScheduleLessonSlot[]> {
  return {
    mon: dayMapToOrderedList(schedule.mon),
    tue: dayMapToOrderedList(schedule.tue),
    wed: dayMapToOrderedList(schedule.wed),
    thu: dayMapToOrderedList(schedule.thu),
    fri: dayMapToOrderedList(schedule.fri),
  };
}

function listToDayMap(list: ScheduleLessonSlot[]): Record<number, ScheduleLessonSlot> {
  const result: Record<number, ScheduleLessonSlot> = {};
  let num = 1;
  for (const slot of list) {
    if (isSlotPopulated(slot)) {
      result[num] = {
        subject: slot.subject.trim(),
        teacher: slot.teacher.trim(),
        adaptationType: slot.adaptationType || 'none',
      };
      num += 1;
    }
  }
  return result;
}

export const ScheduleSection: React.FC<Props> = ({
  studentName,
  schedule,
  readOnly,
  onSaveDay,
}) => {
  const [activeDay, setActiveDay] = useState<DayKey>('mon');
  const [draft, setDraft] = useState<Record<DayKey, ScheduleLessonSlot[]>>(() =>
    scheduleToDraftLists(schedule)
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(scheduleToDraftLists(schedule));
  }, [schedule]);

  const activeLessons = draft[activeDay] || [];

  const updateLessonAt = (index: number, patch: Partial<ScheduleLessonSlot>) => {
    if (readOnly) return;
    setDraft((prev) => {
      const current = prev[activeDay] || [];
      const next = current.map((slot, idx) => (idx === index ? { ...slot, ...patch } : slot));
      return { ...prev, [activeDay]: next };
    });
    setSavedNotice(null);
  };

  const handleAddLesson = () => {
    if (readOnly) return;
    if (activeLessons.length >= MAX_LESSONS_PER_DAY) return;
    setDraft((prev) => ({
      ...prev,
      [activeDay]: [
        ...(prev[activeDay] || []),
        { subject: '', teacher: '', adaptationType: 'none' },
      ],
    }));
    setSavedNotice(null);
  };

  const handleDeleteLesson = async (index: number) => {
    if (readOnly) return;
    const prevList = activeLessons;
    const nextList = activeLessons.filter((_, idx) => idx !== index);
    setDraft((prev) => ({
      ...prev,
      [activeDay]: nextList,
    }));
    try {
      await onSaveDay(activeDay, listToDayMap(nextList));
      const label = WEEKDAYS.find((w) => w.key === activeDay)?.label || activeDay;
      setSavedNotice(`Урок видалено, розклад на ${label.toLowerCase()} оновлено`);
    } catch {
      setDraft((prev) => ({ ...prev, [activeDay]: prevList }));
    }
  };

  const handleSaveDay = async (dayKey: DayKey) => {
    if (readOnly) return;
    const cleanedMap = listToDayMap(draft[dayKey] || []);
    const normalizedList = dayMapToOrderedList(cleanedMap);
    try {
      await onSaveDay(dayKey, cleanedMap);
      setDraft((prev) => ({ ...prev, [dayKey]: normalizedList }));
      const label = WEEKDAYS.find((w) => w.key === dayKey)?.label || dayKey;
      setSavedNotice(`Розклад на ${label.toLowerCase()} збережено`);
    } catch {
      // Error surfaced via App cloudError banner
    }
  };

  const maxWeeklyLessons = useMemo(() => {
    return WEEKDAYS.reduce((max, day) => {
      const filledCount = (draft[day.key] || []).filter(isSlotPopulated).length;
      return Math.max(max, filledCount);
    }, 0);
  }, [draft]);

  const weeklyRowNumbers = useMemo(
    () => Array.from({ length: maxWeeklyLessons }, (_, idx) => idx + 1),
    [maxWeeklyLessons]
  );

  const dayMeta = WEEKDAYS.find((w) => w.key === activeDay)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {studentName}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Розклад уроків (Пн–Пт)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Предмети та тип підтримки автоматично підтягуються у Щоденник спостережень.
          </p>
        </div>
      </div>

      {/* Day Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-surface-subtle border border-slate-200/70 dark:border-slate-800 rounded-xl gap-1">
          {WEEKDAYS.map((day) => {
            const count = (draft[day.key] || []).filter(isSlotPopulated).length;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => {
                  setActiveDay(day.key);
                  setSavedNotice(null);
                }}
                className={`min-h-[40px] px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  activeDay === day.key
                    ? 'bg-surface text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="sm:hidden">{day.short}</span>
                <span className="hidden sm:inline">{day.label}</span>
                {count > 0 && (
                  <span className="font-mono-num text-xs text-slate-400 dark:text-slate-500">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={() => handleSaveDay(activeDay)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Зберегти {dayMeta.short}
          </button>
        )}
      </div>

      {savedNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200">
          {savedNotice}
        </div>
      )}

      {/* Selected Day Dynamic Editor */}
      <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        {activeLessons.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              На {dayMeta.label.toLowerCase()} уроки ще не додані.
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={handleAddLesson}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Додати урок
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeLessons.map((slot, index) => {
              const lessonNum = index + 1;
              return (
                <div
                  key={index}
                  className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center gap-3"
                >
                  <div className="flex items-center justify-between md:w-12 shrink-0">
                    <span className="font-mono-num text-sm font-semibold text-slate-500 dark:text-slate-400">
                      {lessonNum}-й
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLesson(index)}
                        title={`Видалити ${lessonNum}-й урок`}
                        aria-label={`Видалити ${lessonNum}-й урок`}
                        className="md:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex-1 grid grid-cols-1 md:grid-cols-11 gap-3">
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        disabled={readOnly}
                        value={slot.subject}
                        onChange={(e) => updateLessonAt(index, { subject: e.target.value })}
                        placeholder="Предмет (напр. Математика)"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        disabled={readOnly}
                        value={slot.teacher}
                        onChange={(e) => updateLessonAt(index, { teacher: e.target.value })}
                        placeholder="ПІБ учителя"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <select
                        disabled={readOnly}
                        value={slot.adaptationType}
                        onChange={(e) =>
                          updateLessonAt(index, {
                            adaptationType: e.target.value as ScheduleLessonSlot['adaptationType'],
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                      >
                        {(
                          Object.keys(ADAPTATION_LABELS) as ScheduleLessonSlot['adaptationType'][]
                        ).map((k) => (
                          <option key={k} value={k}>
                            {ADAPTATION_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(index)}
                      title={`Видалити ${lessonNum}-й урок`}
                      aria-label={`Видалити ${lessonNum}-й урок`}
                      className="hidden md:inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Add Lesson Footer Button */}
        {!readOnly && activeLessons.length > 0 && activeLessons.length < MAX_LESSONS_PER_DAY && (
          <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-slate-800 bg-surface-subtle/50">
            <button
              type="button"
              onClick={handleAddLesson}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-accent-soft border border-accent-border hover:bg-accent-soft-strong text-sm font-medium text-accent-text inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Додати урок
            </button>
          </div>
        )}
      </div>

      {/* Full Week Compact Overview Table (Dynamic row count matching max lessons across week) */}
      <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <h2 className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
          Зведений тижневий розклад
        </h2>
        {weeklyRowNumbers.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Уроки ще не додані до тижневого розкладу.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-3.5 font-medium w-12">№</th>
                  {WEEKDAYS.map((d) => (
                    <th key={d.key} className="py-3 px-3.5 font-medium min-w-[140px]">
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {weeklyRowNumbers.map((num) => (
                  <tr key={num} className="hover:bg-surface-subtle/40 transition-colors">
                    <td className="py-3 px-3.5 font-mono-num text-slate-500 dark:text-slate-400 align-top">
                      {num}
                    </td>
                    {WEEKDAYS.map((d) => {
                      const filledDayLessons = (draft[d.key] || []).filter(isSlotPopulated);
                      const slot = filledDayLessons[num - 1];
                      return (
                        <td key={d.key} className="py-3 px-3.5 align-top">
                          {slot?.subject ? (
                            <div className="space-y-0.5">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {slot.subject}
                              </div>
                              {slot.teacher && (
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {slot.teacher}
                                </div>
                              )}
                              {slot.adaptationType !== 'none' && (
                                <div className="text-[11px] font-medium text-accent-text">
                                  {ADAPTATION_LABELS[slot.adaptationType]}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-700">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
