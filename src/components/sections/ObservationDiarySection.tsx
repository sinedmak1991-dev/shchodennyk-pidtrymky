import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  createEmptyLessonObservation,
  DIARY_OPTIONS,
  getDayKeyFromDate,
  WEEKDAYS,
} from '../../data/constants';
import type {
  DiaryDayRecord,
  LessonObservation,
  MaterialMastery,
  ScheduleLessonSlot,
  WeeklySchedule,
} from '../../types/journal';

interface Props {
  studentName: string;
  schedule: WeeklySchedule;
  diaryRecords: Record<string, DiaryDayRecord>;
  readOnly: boolean;
  onSaveDay: (record: DiaryDayRecord) => Promise<void> | void;
  onOpenSchedule?: () => void;
  onSelectedDateChange?: (date: string) => void;
}

type SemanticTone = 'positive' | 'caution' | 'alert' | 'accent';

const UKRAINIAN_SHORT_MONTHS = [
  'січ.',
  'лют.',
  'бер.',
  'квіт.',
  'трав.',
  'черв.',
  'лип.',
  'серп.',
  'вер.',
  'жовт.',
  'лист.',
  'груд.',
] as const;

const OPTION_TONE_MAP: Record<string, SemanticTone> = {
  // Позитивні маркери (emerald)
  adapted: 'positive',
  focused: 'positive',
  active: 'positive',
  willing_to_learn: 'positive',
  good: 'positive',
  whole_class: 'positive',
  makes_contact: 'positive',
  independent: 'positive',
  good_own_initiative: 'positive',

  // Нейтральні / потребують уваги (amber)
  easily_distracted: 'caution',
  tires_quickly: 'caution',
  personal_address: 'caution',
  periodic: 'caution',
  mild: 'caution',
  moderate: 'caution',
  indifference: 'caution',
  full_help: 'caution',
  periodic_good: 'caution',
  limited_contact: 'caution',

  // Складні / тривожні маркери (rose)
  conflicts_ignores: 'alert',
  unwilling_to_learn: 'alert',
  severe: 'alert',
  anxious: 'alert',
  agitated: 'alert',
  no_contact_indifference: 'alert',
  ignoring: 'alert',

  // Методичні / організаційні маркери підтримки (акцент поточної теми)
  modified: 'accent',
  partial_help: 'accent',
  verbal_prompt: 'accent',
  guiding_question: 'accent',
  extra_concentration: 'accent',
  organizational_help: 'accent',
  assistant_initiated: 'accent',
};

const ACTIVE_CHIP_TONE_CLASSES: Record<SemanticTone, string> = {
  positive:
    'bg-emerald-50 border-emerald-300/90 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/45 dark:text-emerald-300 shadow-[0_1px_2px_rgba(16,185,129,0.08)]',
  caution:
    'bg-amber-50 border-amber-300/90 text-amber-700 dark:bg-amber-500/15 dark:border-amber-500/45 dark:text-amber-300 shadow-[0_1px_2px_rgba(245,158,11,0.08)]',
  alert:
    'bg-rose-50 border-rose-300/90 text-rose-700 dark:bg-rose-500/15 dark:border-rose-500/45 dark:text-rose-300 shadow-[0_1px_2px_rgba(244,63,94,0.08)]',
  accent:
    'bg-accent-soft border-accent-border text-accent-text shadow-[0_1px_2px_rgba(15,23,42,0.05)]',
};

const MASTERY_SUMMARY_TEXT_CLASSES: Record<string, string> = {
  good: 'text-emerald-700 dark:text-emerald-400',
  mild: 'text-amber-700 dark:text-amber-400',
  moderate: 'text-amber-700 dark:text-amber-400',
  severe: 'text-rose-700 dark:text-rose-400',
};

function getOptionTone(optionId: string): SemanticTone {
  return OPTION_TONE_MAP[optionId] ?? 'accent';
}

function formatUkrainianShortDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const monthLabel = UKRAINIAN_SHORT_MONTHS[month - 1];
  if (!monthLabel) return dateStr;
  return `${day} ${monthLabel} ${year}`;
}

const MAX_LESSONS_PER_DAY = 12;

function isScheduleSlotPopulated(slot?: ScheduleLessonSlot): boolean {
  if (!slot) return false;
  return Boolean(
    slot.subject.trim() ||
      slot.teacher.trim() ||
      (slot.adaptationType && slot.adaptationType !== 'none')
  );
}

function getScheduledLessonNumbers(
  daySlots: Record<number, ScheduleLessonSlot> | undefined
): number[] {
  if (!daySlots) return [];
  return Object.entries(daySlots)
    .filter(([, slot]) => isScheduleSlotPopulated(slot))
    .map(([k]) => Number(k))
    .filter((n) => !Number.isNaN(n) && n >= 1 && n <= MAX_LESSONS_PER_DAY)
    .sort((a, b) => a - b);
}

function countFilledIndicators(l: LessonObservation): number {
  return (
    l.taskContent.length +
    l.behavior.length +
    l.learningActivity.length +
    (l.mastery ? 1 : 0) +
    l.teacherInteraction.length +
    l.assistantInteraction.length +
    l.peerInteraction.length
  );
}

function hasLessonObservations(l: LessonObservation | undefined): boolean {
  if (!l) return false;
  return Boolean(
    countFilledIndicators(l) > 0 ||
      l.topic.trim().length > 0 ||
      l.comment.trim().length > 0
  );
}

function hasLessonContent(l: LessonObservation | undefined): boolean {
  if (!l) return false;
  return Boolean(hasLessonObservations(l) || l.subject.trim().length > 0);
}

function buildDayDraft(
  date: string,
  existing: DiaryDayRecord | undefined,
  schedule: WeeklySchedule
): DiaryDayRecord {
  const dayKey = getDayKeyFromDate(date);
  const daySlots = dayKey ? schedule[dayKey] : undefined;
  const scheduledNums = getScheduledLessonNumbers(daySlots);
  const scheduledSet = new Set(scheduledNums);
  const lessons: Record<number, LessonObservation> = {};

  // 1. Include all lessons defined in the schedule for this weekday
  for (const num of scheduledNums) {
    const prev = existing?.lessons?.[num];
    const schedSlot = daySlots?.[num];
    if (prev) {
      lessons[num] = {
        ...prev,
        lessonNumber: num,
        subject: prev.subject || schedSlot?.subject || '',
      };
    } else {
      lessons[num] = createEmptyLessonObservation(
        num,
        schedSlot?.subject || '',
        schedSlot?.adaptationType || 'none'
      );
    }
  }

  // 2. For saved days, preserve any unscheduled lessons that already have filled data
  // (hides legacy empty ghost slots like "Урок №2–6 · Предмет не вказано · Не заповнено")
  if (existing?.lessons) {
    for (const [key, prev] of Object.entries(existing.lessons)) {
      const num = Number(key);
      if (Number.isNaN(num) || num < 1 || num > MAX_LESSONS_PER_DAY) continue;
      if (scheduledSet.has(num)) continue;
      if (hasLessonContent(prev)) {
        lessons[num] = {
          ...prev,
          lessonNumber: num,
        };
      }
    }
  }

  return {
    date,
    lessons,
    daySummary: existing?.daySummary || '',
    updatedAt: existing?.updatedAt,
  };
}

function buildInitialExpandedMap(record: DiaryDayRecord): Record<number, boolean> {
  const nums = Object.keys(record.lessons)
    .map(Number)
    .filter((n) => !Number.isNaN(n) && n >= 1 && n <= MAX_LESSONS_PER_DAY)
    .sort((a, b) => a - b);
  const map: Record<number, boolean> = {};
  nums.forEach((num, idx) => {
    map[num] = idx === 0;
  });
  return map;
}

function shiftDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export const ObservationDiarySection: React.FC<Props> = ({
  studentName,
  schedule,
  diaryRecords,
  readOnly,
  onSaveDay,
  onOpenSchedule,
  onSelectedDateChange,
}) => {
  const availableDates = useMemo(
    () => Object.keys(diaryRecords).sort((a, b) => b.localeCompare(a)),
    [diaryRecords]
  );

  const [selectedDate, setSelectedDate] = useState<string>(
    availableDates[0] || new Date().toISOString().slice(0, 10)
  );
  const [draft, setDraft] = useState<DiaryDayRecord>(() =>
    buildDayDraft(selectedDate, diaryRecords[selectedDate], schedule)
  );
  const [expandedLessons, setExpandedLessons] = useState<Record<number, boolean>>(() =>
    buildInitialExpandedMap(buildDayDraft(selectedDate, diaryRecords[selectedDate], schedule))
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    const nextDraft = buildDayDraft(selectedDate, diaryRecords[selectedDate], schedule);
    setDraft(nextDraft);
    setExpandedLessons(buildInitialExpandedMap(nextDraft));
    setIsDirty(false);
    setSavedNotice(null);
  }, [selectedDate, diaryRecords, schedule]);

  useEffect(() => {
    onSelectedDateChange?.(selectedDate);
  }, [selectedDate, onSelectedDateChange]);

  const dayKey = getDayKeyFromDate(selectedDate);
  const weekdayLabel = dayKey
    ? WEEKDAYS.find((w) => w.key === dayKey)?.label
    : 'Вихідний день';

  const hasSavedEntry = Boolean(diaryRecords[selectedDate]);

  const scheduledNumSet = useMemo(() => {
    const daySlots = dayKey ? schedule[dayKey] : undefined;
    return new Set(getScheduledLessonNumbers(daySlots));
  }, [dayKey, schedule]);

  const lessonNumbers = useMemo(
    () =>
      Object.keys(draft.lessons)
        .map(Number)
        .filter((n) => !Number.isNaN(n) && n >= 1 && n <= MAX_LESSONS_PER_DAY)
        .sort((a, b) => a - b),
    [draft.lessons]
  );

  const toggleLessonAccordion = (num: number) => {
    setExpandedLessons((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  const setAllExpanded = (open: boolean) => {
    const next: Record<number, boolean> = {};
    lessonNumbers.forEach((num) => {
      next[num] = open;
    });
    setExpandedLessons(next);
  };

  const updateLesson = (num: number, patch: Partial<LessonObservation>) => {
    if (readOnly) return;
    setDraft((prev) => ({
      ...prev,
      lessons: {
        ...prev.lessons,
        [num]: { ...prev.lessons[num], ...patch },
      },
    }));
    setIsDirty(true);
    setSavedNotice(null);
  };

  const toggleCheckbox = (
    num: number,
    field:
      | 'taskContent'
      | 'behavior'
      | 'learningActivity'
      | 'teacherInteraction'
      | 'assistantInteraction'
      | 'peerInteraction',
    value: string
  ) => {
    if (readOnly) return;
    const current = draft.lessons[num][field];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    updateLesson(num, { [field]: next });
  };

  const syncFromSchedule = () => {
    if (readOnly || !dayKey) return;
    const slots = schedule[dayKey] || {};
    const scheduledNums = getScheduledLessonNumbers(slots);
    const scheduledSet = new Set(scheduledNums);
    const nextLessons: Record<number, LessonObservation> = {};

    // 1. Add/update every lesson present in the current schedule for this day
    for (const num of scheduledNums) {
      const slot = slots[num];
      const base =
        draft.lessons[num] ||
        createEmptyLessonObservation(num, slot?.subject || '', slot?.adaptationType || 'none');
      const nextTask = [...base.taskContent];
      if (
        (slot?.adaptationType === 'adaptation' || slot?.adaptationType === 'both') &&
        !nextTask.includes('adapted')
      ) {
        nextTask.push('adapted');
      }
      if (
        (slot?.adaptationType === 'modification' || slot?.adaptationType === 'both') &&
        !nextTask.includes('modified')
      ) {
        nextTask.push('modified');
      }
      nextLessons[num] = {
        ...base,
        lessonNumber: num,
        subject: slot?.subject?.trim() || base.subject,
        taskContent: nextTask,
      };
    }

    // 2. Preserve any unscheduled lesson ONLY if it already has saved notes/indicators;
    // drop empty cards ("Предмет не вказано") that are not in the schedule
    for (const [key, lesson] of Object.entries(draft.lessons)) {
      const num = Number(key);
      if (Number.isNaN(num) || num < 1 || num > MAX_LESSONS_PER_DAY) continue;
      if (scheduledSet.has(num)) continue;
      if (hasLessonObservations(lesson)) {
        nextLessons[num] = {
          ...lesson,
          lessonNumber: num,
        };
      }
    }

    const nextNums = Object.keys(nextLessons)
      .map(Number)
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b);

    setDraft((prev) => ({ ...prev, lessons: nextLessons }));
    setExpandedLessons((prev) => {
      const next: Record<number, boolean> = {};
      const hasAnyOpen = nextNums.some((n) => prev[n]);
      nextNums.forEach((n, idx) => {
        next[n] = hasAnyOpen ? Boolean(prev[n]) : idx === 0;
      });
      return next;
    });

    setIsDirty(true);
    setSavedNotice(null);
  };

  const handleAddExtraLesson = () => {
    if (readOnly || lessonNumbers.length >= MAX_LESSONS_PER_DAY) return;
    let nextNum = 1;
    if (lessonNumbers.length > 0) {
      const maxExisting = lessonNumbers[lessonNumbers.length - 1];
      if (maxExisting < MAX_LESSONS_PER_DAY) {
        nextNum = maxExisting + 1;
      } else {
        for (let candidate = 1; candidate <= MAX_LESSONS_PER_DAY; candidate++) {
          if (!draft.lessons[candidate]) {
            nextNum = candidate;
            break;
          }
        }
      }
    }

    setDraft((prev) => ({
      ...prev,
      lessons: {
        ...prev.lessons,
        [nextNum]: createEmptyLessonObservation(nextNum, '', 'none'),
      },
    }));
    setExpandedLessons((prev) => ({ ...prev, [nextNum]: true }));
    setIsDirty(true);
    setSavedNotice(null);
  };

  const handleRemoveUnscheduledLesson = (num: number) => {
    if (readOnly || scheduledNumSet.has(num)) return;
    setDraft((prev) => {
      const nextLessons = { ...prev.lessons };
      delete nextLessons[num];
      return { ...prev, lessons: nextLessons };
    });
    setExpandedLessons((prev) => {
      const next = { ...prev };
      delete next[num];
      return next;
    });
    setIsDirty(true);
    setSavedNotice(null);
  };

  const handleSave = async () => {
    if (readOnly || saving) return;
    setSaving(true);
    try {
      // Strip completely empty unscheduled slots before persisting
      const cleanedLessons: Record<number, LessonObservation> = {};
      for (const [key, lesson] of Object.entries(draft.lessons)) {
        const num = Number(key);
        if (Number.isNaN(num) || num < 1 || num > MAX_LESSONS_PER_DAY) continue;
        if (scheduledNumSet.has(num) || hasLessonContent(lesson)) {
          cleanedLessons[num] = { ...lesson, lessonNumber: num };
        }
      }

      const payload: DiaryDayRecord = {
        ...draft,
        lessons: cleanedLessons,
        updatedAt: new Date().toISOString(),
      };
      await onSaveDay(payload);
      setDraft(payload);
      setIsDirty(false);
      setSavedNotice('День збережено');
    } catch {
      // Error surfaced via App cloudError banner
    } finally {
      setSaving(false);
    }
  };

  const inactiveChipClass =
    'bg-slate-50/90 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100';

  const renderChipGroup = (
    lessonNum: number,
    title: string,
    field:
      | 'taskContent'
      | 'behavior'
      | 'learningActivity'
      | 'teacherInteraction'
      | 'assistantInteraction'
      | 'peerInteraction',
    options: readonly { id: string; label: string }[]
  ) => {
    const selected = draft.lessons[lessonNum][field];
    return (
      <div className="mt-5">
        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
          {title}
        </div>
        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const active = selected.includes(opt.id);
            const tone = getOptionTone(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                disabled={readOnly}
                onClick={() => toggleCheckbox(lessonNum, field, opt.id)}
                className={`px-3 py-1.5 rounded-full border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all ${
                  active ? ACTIVE_CHIP_TONE_CLASSES[tone] : inactiveChipClass
                } ${readOnly ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'}`}
                aria-pressed={active}
              >
                {active && <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />}
                <span className="leading-snug">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Date Control Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {studentName}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Щоденник спостережень розвитку дитини з ООП
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {weekdayLabel} · {formatUkrainianShortDate(selectedDate)} ·{' '}
            {hasSavedEntry ? 'Запис збережено в журналі' : 'Новий день спостережень'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Попередній день"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative flex items-center px-2">
              <Calendar className="w-4 h-4 text-slate-400 mr-2 shrink-0 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="bg-transparent text-sm font-mono-num font-medium text-slate-900 dark:text-slate-100 py-2 border-0 focus:shadow-none"
                aria-label="Обрати дату спостережень"
              />
            </div>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Наступний день"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {!readOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Збереження...' : 'Зберегти день'}
            </button>
          )}
        </div>
      </div>

      {/* Visually Separated Saved Dates & Actions Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl px-4 py-3 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 mr-0.5">
            Збережені дати:
          </span>
          {availableDates.length > 0 ? (
            availableDates.slice(0, 6).map((dt) => {
              const isSelected = dt === selectedDate;
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setSelectedDate(dt)}
                  title={dt}
                  className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium tabular-nums transition-all whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {formatUkrainianShortDate(dt)}
                </button>
              );
            })
          ) : (
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Ще немає збережених днів
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800 lg:pt-0 lg:border-t-0 lg:pl-4 lg:border-l lg:border-slate-200/80 dark:lg:border-slate-800 shrink-0">
          {!readOnly && dayKey && (
            <button
              type="button"
              onClick={syncFromSchedule}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Підтягнути з розкладу
            </button>
          )}
          {lessonNumbers.length > 0 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAllExpanded(true)}
                className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap cursor-pointer"
              >
                Розгорнути всі
              </button>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => setAllExpanded(false)}
                className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap cursor-pointer"
              >
                Згорнути всі
              </button>
            </div>
          )}
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200 flex items-center justify-between"
        >
          <span>
            {savedNotice} ({formatUkrainianShortDate(selectedDate)})
          </span>
          <span className="text-xs font-mono-num font-semibold">OK</span>
        </div>
      )}

      {/* Schedule-synced Lesson Accordions */}
      {lessonNumbers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 inline-flex items-center justify-center">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              На цей день у розкладі немає уроків
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {dayKey
                ? `Додайте предмети на ${(weekdayLabel || '').toLowerCase()} у розділі «Розклад», і вони автоматично відобразяться у щоденнику.`
                : 'Обрана дата припадає на вихідний день. За потреби ви можете додати позаплановий урок або переглянути тижневий розклад.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {onOpenSchedule && (
              <button
                type="button"
                onClick={onOpenSchedule}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                Перейти до розкладу
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {!readOnly && (
              <button
                type="button"
                onClick={handleAddExtraLesson}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Додати урок
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {lessonNumbers.map((num) => {
            const lesson = draft.lessons[num];
            if (!lesson) return null;
            const isOpen = Boolean(expandedLessons[num]);
            const filledCount = countFilledIndicators(lesson);
            const isUnscheduled = !scheduledNumSet.has(num);
            const masteryTitle = DIARY_OPTIONS.mastery.find((m) => m.id === lesson.mastery)?.label;
            const masteryColorClass =
              (lesson.mastery && MASTERY_SUMMARY_TEXT_CLASSES[lesson.mastery]) ||
              'text-slate-700 dark:text-slate-300';

            return (
              <div
                key={num}
                className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden transition-shadow"
              >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => toggleLessonAccordion(num)}
                className="w-full min-h-[60px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-text flex items-center justify-center font-bold text-sm tabular-nums shrink-0">
                    {String(num).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {lesson.subject
                        ? `${num}-й урок · ${lesson.subject}`
                        : `Урок №${num} · Предмет не вказано`}
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                      {lesson.topic && <span className="truncate max-w-xs">{lesson.topic}</span>}
                      {lesson.topic && masteryTitle && <span aria-hidden="true">·</span>}
                      {masteryTitle && (
                        <span className={`font-medium ${masteryColorClass}`}>{masteryTitle}</span>
                      )}
                      {(lesson.topic || masteryTitle) && filledCount > 0 && (
                        <span aria-hidden="true">·</span>
                      )}
                      <span className="font-mono-num">
                        {filledCount > 0 ? `Позначок: ${filledCount}` : 'Не заповнено'}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="text-slate-400 dark:text-slate-500 shrink-0">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </span>
              </button>

              {/* Accordion Body */}
              {isOpen && (
                <div className="px-5 pb-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                  {/* Subject & Topic */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        Навчальний предмет
                      </span>
                      <input
                        type="text"
                        disabled={readOnly}
                        value={lesson.subject}
                        onChange={(e) => updateLesson(num, { subject: e.target.value })}
                        placeholder="Наприклад: Українська мова"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-80"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        Тема уроку
                      </span>
                      <input
                        type="text"
                        disabled={readOnly}
                        value={lesson.topic}
                        onChange={(e) => updateLesson(num, { topic: e.target.value })}
                        placeholder="Коротка тема уроку"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-80"
                      />
                    </label>
                  </div>

                  {/* 1. Зміст завдань */}
                  {renderChipGroup(num, 'Зміст завдань', 'taskContent', DIARY_OPTIONS.taskContent)}

                  {/* 2. Поведінка */}
                  {renderChipGroup(num, 'Поведінка під час уроку', 'behavior', DIARY_OPTIONS.behavior)}

                  {/* 3. Навчальна діяльність */}
                  {renderChipGroup(
                    num,
                    'Навчальна діяльність',
                    'learningActivity',
                    DIARY_OPTIONS.learningActivity
                  )}

                  {/* 4. Засвоєння матеріалу (один варіант, компактні семантичні теги) */}
                  <div className="mt-5">
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
                      Засвоєння матеріалу (оберіть один варіант)
                    </div>
                    <div className="flex flex-wrap gap-2" role="radiogroup">
                      {DIARY_OPTIONS.mastery.map((opt) => {
                        const selected = lesson.mastery === opt.id;
                        const tone = getOptionTone(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={readOnly}
                            onClick={() =>
                              updateLesson(num, {
                                mastery: (selected ? '' : opt.id) as MaterialMastery,
                              })
                            }
                            className={`px-3 py-1.5 rounded-full border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all ${
                              selected ? ACTIVE_CHIP_TONE_CLASSES[tone] : inactiveChipClass
                            } ${readOnly ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'}`}
                          >
                            {selected && <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />}
                            <span className="leading-snug">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. Взаємодія з вчителем */}
                  {renderChipGroup(
                    num,
                    'Взаємодія з вчителем',
                    'teacherInteraction',
                    DIARY_OPTIONS.teacherInteraction
                  )}

                  {/* 6. Взаємодія з асистентом */}
                  {renderChipGroup(
                    num,
                    'Взаємодія з асистентом',
                    'assistantInteraction',
                    DIARY_OPTIONS.assistantInteraction
                  )}

                  {/* 7. Взаємодія з однокласниками */}
                  {renderChipGroup(
                    num,
                    'Взаємодія з однокласниками',
                    'peerInteraction',
                    DIARY_OPTIONS.peerInteraction
                  )}

                  {/* Коментар до уроку */}
                  <label className="block mt-5">
                    <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">
                      Додатковий коментар до уроку
                    </span>
                    <textarea
                      rows={2}
                      disabled={readOnly}
                      value={lesson.comment}
                      onChange={(e) => updateLesson(num, { comment: e.target.value })}
                      placeholder="Стислі спостереження, використані підказки чи успіхи учня..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-80"
                    />
                  </label>

                  {!readOnly && isUnscheduled && (
                    <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        Позаплановий урок (відсутній у поточному розкладі)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveUnscheduledLesson(num)}
                        className="min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Прибрати урок
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!readOnly && lessonNumbers.length < MAX_LESSONS_PER_DAY && (
          <div className="flex justify-start pt-1">
            <button
              type="button"
              onClick={handleAddExtraLesson}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 bg-white/70 dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Додати урок
            </button>
          </div>
        )}
      </div>
      )}

      {/* Day Summary & Footer Save Action */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
        <label className="block">
          <span className="block text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Загальний підсумок дня
          </span>
          <textarea
            rows={3}
            disabled={readOnly}
            value={draft.daySummary}
            onChange={(e) => {
              if (readOnly) return;
              setDraft((prev) => ({ ...prev, daySummary: e.target.value }));
              setIsDirty(true);
              setSavedNotice(null);
            }}
            placeholder="Загальна оцінка працездатності, емоційного стану дитини та рекомендації на наступний день..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-80"
          />
        </label>

        {!readOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isDirty
                ? 'Є незбережені зміни за обрану дату'
                : savedNotice || 'Усі зміни актуальні'}
            </span>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Збереження...' : 'Зберегти день'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
