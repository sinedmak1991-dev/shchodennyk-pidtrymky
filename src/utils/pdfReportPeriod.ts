import type { DiaryDayRecord, LessonObservation } from '../types/journal';

export type PdfPeriodType = 'day' | 'week' | 'month' | 'semester';

export interface PdfReportPeriod {
  type: PdfPeriodType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  label: string; // e.g. "Звіт за тиждень: 21.12.2026 – 27.12.2026"
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(dt: Date): string {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function parseIsoDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date();
}

export function formatDateDotUa(dateStr?: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return dateStr;
}

export function getWeekRange(dateStr: string): { startDate: string; endDate: string } {
  const dt = parseIsoDate(dateStr);
  const jsDay = dt.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + diffToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return {
    startDate: toIsoDate(monday),
    endDate: toIsoDate(sunday),
  };
}

export function getMonthRange(yearMonth: string): { startDate: string; endDate: string } {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m || Number.isNaN(y) || Number.isNaN(m)) {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: toIsoDate(first), endDate: toIsoDate(last) };
  }
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  return {
    startDate: toIsoDate(first),
    endDate: toIsoDate(last),
  };
}

export function getDefaultSemesterForDate(dateStr: string): {
  semester: 1 | 2;
  academicStartYear: number;
} {
  const dt = parseIsoDate(dateStr);
  const year = dt.getFullYear();
  const month = dt.getMonth() + 1; // 1..12
  if (month >= 9) {
    return { semester: 1, academicStartYear: year };
  }
  return { semester: 2, academicStartYear: year - 1 };
}

export function getSemesterRange(
  semester: 1 | 2,
  academicStartYear: number
): { startDate: string; endDate: string } {
  if (semester === 1) {
    return {
      startDate: `${academicStartYear}-09-01`,
      endDate: `${academicStartYear}-12-31`,
    };
  }
  return {
    startDate: `${academicStartYear + 1}-01-01`,
    endDate: `${academicStartYear + 1}-05-31`,
  };
}

export function buildPeriodLabel(
  type: PdfPeriodType,
  startDate: string,
  endDate: string,
  semesterPreset?: 1 | 2 | 'custom'
): string {
  const startUa = formatDateDotUa(startDate);
  const endUa = formatDateDotUa(endDate);
  if (type === 'day') {
    return `Звіт за день: ${startUa}`;
  }
  if (type === 'week') {
    return `Звіт за тиждень: ${startUa} – ${endUa}`;
  }
  if (type === 'month') {
    return `Звіт за місяць: ${startUa} – ${endUa}`;
  }
  const semSuffix =
    semesterPreset === 1 ? ' (І семестр)' : semesterPreset === 2 ? ' (ІІ семестр)' : '';
  return `Звіт за семестр${semSuffix}: ${startUa} – ${endUa}`;
}

export function isDiaryLessonPopulated(l?: LessonObservation): boolean {
  if (!l) return false;
  return Boolean(
    l.subject?.trim() ||
      l.topic?.trim() ||
      l.mastery ||
      (l.taskContent && l.taskContent.length > 0) ||
      (l.behavior && l.behavior.length > 0) ||
      (l.learningActivity && l.learningActivity.length > 0) ||
      (l.teacherInteraction && l.teacherInteraction.length > 0) ||
      (l.assistantInteraction && l.assistantInteraction.length > 0) ||
      (l.peerInteraction && l.peerInteraction.length > 0) ||
      l.comment?.trim()
  );
}

export function filterDiaryDaysInPeriod(
  diary: Record<string, DiaryDayRecord>,
  startDate: string,
  endDate: string
): DiaryDayRecord[] {
  if (!startDate || !endDate || startDate > endDate) return [];
  return Object.values(diary)
    .filter((day) => {
      if (!day?.date) return false;
      if (day.date < startDate || day.date > endDate) return false;
      const hasSummary = Boolean(day.daySummary?.trim());
      const hasAnyLesson = Object.values(day.lessons || {}).some((l) =>
        isDiaryLessonPopulated(l)
      );
      return hasSummary || hasAnyLesson;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
