import type { Content, CustomTableLayout, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { PdfMakeBrowserInstance } from 'pdfmake/build/pdfmake';
import {
  ATTENDANCE_STATUS_META,
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_EDUCATION_LEVEL,
  DEFAULT_INSTITUTION_NAME,
  DIARY_OPTIONS,
  getDayKeyFromDate,
  WEEKDAYS,
} from '../data/constants';
import type { AssistantJournalData, StudentJournalBundle, UserRole } from '../types/journal';
import {
  filterDiaryDaysInPeriod,
  formatDateDotUa,
  isDiaryLessonPopulated,
  type PdfReportPeriod,
} from './pdfReportPeriod';

function mapIdsToLabels(ids: string[], options: readonly { id: string; label: string }[]): string {
  return (ids || [])
    .map((id) => options.find((o) => o.id === id)?.label || id)
    .filter(Boolean)
    .join(', ');
}

function masteryLabel(id: string): string {
  return DIARY_OPTIONS.mastery.find((m) => m.id === id)?.label || '—';
}

function textOrDash(val?: string | null): string {
  const cleaned = (val || '').trim();
  return cleaned.length > 0 ? cleaned : '—';
}

const TABLE_LAYOUT: CustomTableLayout = {
  hLineWidth: (i, node) => (i === 0 || i === node.table.body.length || i === 1 ? 0.75 : 0.45),
  vLineWidth: () => 0.45,
  hLineColor: (i, node) =>
    i === 0 || i === node.table.body.length || i === 1 ? '#94A3B8' : '#CBD5E1',
  vLineColor: () => '#CBD5E1',
  paddingLeft: () => 5,
  paddingRight: () => 5,
  paddingTop: () => 4,
  paddingBottom: () => 4,
};

function th(text: string, alignment: 'left' | 'center' | 'right' = 'left'): TableCell {
  return {
    text,
    bold: true,
    fontSize: 8.5,
    color: '#0F172A',
    fillColor: '#F1F5F9',
    alignment,
  };
}

function td(
  text: string,
  opts?: { bold?: boolean; alignment?: 'left' | 'center' | 'right'; color?: string; fontSize?: number }
): TableCell {
  return {
    text,
    fontSize: opts?.fontSize ?? 8.5,
    bold: opts?.bold ?? false,
    alignment: opts?.alignment ?? 'left',
    color: opts?.color ?? '#111827',
  };
}

function unwrapPdfMake(mod: unknown): PdfMakeBrowserInstance {
  let candidate: unknown = mod;
  for (let i = 0; i < 4; i++) {
    if (
      candidate &&
      typeof candidate === 'object' &&
      'createPdf' in candidate &&
      typeof (candidate as { createPdf?: unknown }).createPdf === 'function'
    ) {
      return candidate as PdfMakeBrowserInstance;
    }
    if (candidate && typeof candidate === 'object' && 'default' in candidate) {
      candidate = (candidate as { default: unknown }).default;
    } else {
      break;
    }
  }
  const winPdfMake = (window as unknown as { pdfMake?: PdfMakeBrowserInstance }).pdfMake;
  if (winPdfMake && typeof winPdfMake.createPdf === 'function') {
    return winPdfMake;
  }
  throw new Error('Не вдалося ініціалізувати модуль pdfMake');
}

function extractCleanFontVfs(mod: unknown): Record<string, string> {
  const candidates: unknown[] = [mod];
  let cur: unknown = mod;
  for (let i = 0; i < 4; i++) {
    if (cur && typeof cur === 'object') {
      const obj = cur as Record<string, unknown>;
      if (obj.pdfMake && typeof obj.pdfMake === 'object' && 'vfs' in obj.pdfMake) {
        candidates.push((obj.pdfMake as { vfs?: unknown }).vfs);
      }
      if ('vfs' in obj && obj.vfs && typeof obj.vfs === 'object') {
        candidates.push(obj.vfs);
      }
      if ('default' in obj && obj.default && typeof obj.default === 'object') {
        cur = obj.default;
        candidates.push(cur);
        continue;
      }
    }
    break;
  }

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'object') continue;
    const raw = candidate as Record<string, unknown>;
    const cleanVfs: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (
        typeof value === 'string' &&
        value.length > 0 &&
        /\.(ttf|otf|ttc|woff2?)$/i.test(key)
      ) {
        cleanVfs[key] = value;
      }
    }
    if (Object.keys(cleanVfs).length > 0) {
      return cleanVfs;
    }
  }

  throw new Error('Не вдалося завантажити шрифти Roboto для кирилиці');
}

let pdfMakeReadyPromise: Promise<PdfMakeBrowserInstance> | null = null;

async function getPdfMakeInstance(): Promise<PdfMakeBrowserInstance> {
  if (!pdfMakeReadyPromise) {
    pdfMakeReadyPromise = (async () => {
      const [pdfMakeMod, vfsMod] = await Promise.all([
        import('pdfmake/build/pdfmake'),
        import('pdfmake/build/vfs_fonts'),
      ]);
      const pdfMake = unwrapPdfMake(pdfMakeMod);
      const cleanVfs = extractCleanFontVfs(vfsMod);

      if (typeof pdfMake.addVirtualFileSystem === 'function') {
        pdfMake.addVirtualFileSystem(cleanVfs);
      } else {
        pdfMake.vfs = cleanVfs;
      }
      return pdfMake;
    })().catch((err) => {
      pdfMakeReadyPromise = null;
      throw err;
    });
  }
  return pdfMakeReadyPromise;
}

export interface ExportDiaryPeriodPdfOptions {
  student: StudentJournalBundle;
  assistantData?: AssistantJournalData;
  role: UserRole;
  period: PdfReportPeriod;
}

/**
 * Генерує періодичний PDF-звіт (A4) із хронологічними записами Щоденника спостережень
 * за обраний діапазон дат (день, тиждень, місяць або семестр).
 */
export async function exportDiaryPeriodToPdf({
  student,
  assistantData,
  role,
  period,
}: ExportDiaryPeriodPdfOptions): Promise<string> {
  if (role !== 'admin' && role !== 'assistant') {
    throw new Error('Звіт PDF доступний лише для асистента вчителя та адміністратора.');
  }

  const diaryDays = filterDiaryDaysInPeriod(student.diary, period.startDate, period.endDate);
  if (diaryDays.length === 0) {
    throw new Error('EMPTY_PERIOD');
  }

  const pdfMake = await getPdfMakeInstance();
  const p = student.profile;

  const institutionName =
    assistantData?.assistant.institutionName ||
    assistantData?.assistant.schoolName ||
    DEFAULT_INSTITUTION_NAME;
  const educationLevel = assistantData?.assistant.educationLevel || DEFAULT_EDUCATION_LEVEL;
  const academicYear = assistantData?.assistant.academicYear || DEFAULT_ACADEMIC_YEAR;
  const exportDateLabel = new Date().toLocaleDateString('uk-UA');

  let totalFilledLessons = 0;
  const dayBlocks: Content[] = [];

  diaryDays.forEach((day) => {
    const filledLessons: TableCell[][] = [];
    const lessonNums = Object.keys(day.lessons || {})
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 12)
      .sort((a, b) => a - b);

    for (const num of lessonNums) {
      const l = day.lessons[num];
      if (isDiaryLessonPopulated(l)) {
        totalFilledLessons += 1;
        const taskPart = mapIdsToLabels(l.taskContent, DIARY_OPTIONS.taskContent);
        const behaviorPart = mapIdsToLabels(l.behavior, DIARY_OPTIONS.behavior);
        const activityPart = mapIdsToLabels(l.learningActivity, DIARY_OPTIONS.learningActivity);
        const teacherPart = mapIdsToLabels(l.teacherInteraction, DIARY_OPTIONS.teacherInteraction);
        const assistantPart = mapIdsToLabels(
          l.assistantInteraction,
          DIARY_OPTIONS.assistantInteraction
        );
        const peerPart = mapIdsToLabels(l.peerInteraction, DIARY_OPTIONS.peerInteraction);

        const interactionLines = [
          teacherPart ? `Учитель: ${teacherPart}` : '',
          assistantPart ? `Асистент: ${assistantPart}` : '',
          peerPart ? `Однокласники: ${peerPart}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const behaviorLines = [
          behaviorPart ? `Поведінка: ${behaviorPart}` : '',
          activityPart ? `Активність: ${activityPart}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const subjectTopic = [
          l.subject ? `${num}. ${l.subject}` : `Урок ${num}`,
          l.topic ? `Тема: ${l.topic}` : '',
          taskPart ? `Завдання: ${taskPart}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        filledLessons.push([
          td(subjectTopic, { fontSize: 8 }),
          td(masteryLabel(l.mastery), { fontSize: 8 }),
          td(behaviorLines || '—', { fontSize: 8 }),
          td(interactionLines || '—', { fontSize: 8 }),
          td(textOrDash(l.comment), { fontSize: 8 }),
        ]);
      }
    }

    const dayKey = getDayKeyFromDate(day.date);
    const weekdayName = dayKey
      ? WEEKDAYS.find((w) => w.key === dayKey)?.label
      : 'Вихідний день';
    const att = student.attendance[day.date];
    const attLabel = att
      ? ` · Відвідування: ${ATTENDANCE_STATUS_META[att.status]?.label || att.status}`
      : '';

    dayBlocks.push({
      text: `${weekdayName}, ${formatDateDotUa(day.date)}${attLabel}`,
      bold: true,
      fontSize: 9.5,
      color: '#0F172A',
      margin: [0, 10, 0, 4],
    });

    if (filledLessons.length > 0) {
      dayBlocks.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ['22%', '14%', '22%', '24%', '18%'],
          body: [
            [
              th('Урок / Предмет / Тема'),
              th('Засвоєння'),
              th('Поведінка та діяльність'),
              th('Взаємодія'),
              th('Коментар'),
            ],
            ...filledLessons,
          ],
        },
        layout: TABLE_LAYOUT,
      });
    }

    if (day.daySummary?.trim()) {
      dayBlocks.push({
        text: [
          { text: 'Загальний підсумок дня: ', bold: true, color: '#334155' },
          { text: day.daySummary.trim(), color: '#111827' },
        ],
        fontSize: 8.5,
        margin: [0, 4, 0, 4],
      });
    }
  });

  const content: Content[] = [
    {
      text: `${institutionName} · ${educationLevel}`,
      fontSize: 8.5,
      color: '#475569',
      alignment: 'center',
      margin: [0, 0, 0, 3],
    },
    {
      text: 'ЩОДЕННИК ПІДТРИМКИ · ЗВІТ СПОСТЕРЕЖЕНЬ',
      fontSize: 15,
      bold: true,
      color: '#000000',
      alignment: 'center',
      margin: [0, 0, 0, 2],
    },
    {
      text: `Періодичний звіт асистента вчителя · ${academicYear}`,
      fontSize: 9.5,
      color: '#334155',
      alignment: 'center',
      margin: [0, 0, 0, 8],
    },
    {
      table: {
        widths: ['*', 'auto'],
        body: [
          [
            {
              text: [
                { text: 'Учень / учениця: ', bold: true, color: '#334155' },
                { text: textOrDash(p.fullName), bold: true, color: '#000000' },
                p.grade ? { text: ` · ${p.grade} клас`, color: '#334155' } : '',
              ],
              fontSize: 9.5,
              border: [false, true, false, false],
              margin: [0, 5, 0, 2],
            },
            {
              text: `Дата формування: ${exportDateLabel}`,
              fontSize: 8.5,
              color: '#475569',
              alignment: 'right',
              border: [false, true, false, false],
              margin: [0, 6, 0, 2],
            },
          ],
          [
            {
              text: period.label,
              bold: true,
              fontSize: 9.5,
              color: '#0F172A',
              border: [false, false, false, true],
              margin: [0, 1, 0, 5],
            },
            {
              text: p.assistantName ? `Асистент: ${p.assistantName}` : '',
              fontSize: 8.5,
              color: '#475569',
              alignment: 'right',
              border: [false, false, false, true],
              margin: [0, 2, 0, 5],
            },
          ],
        ],
      },
      layout: {
        hLineWidth: () => 0.75,
        hLineColor: () => '#94A3B8',
        vLineWidth: () => 0,
      },
      margin: [0, 0, 0, 6],
    },
    {
      text: `Збережених днів у періоді: ${diaryDays.length} · Зафіксовано уроків: ${totalFilledLessons}`,
      fontSize: 8.5,
      color: '#475569',
      margin: [0, 0, 0, 2],
    },
    ...dayBlocks,
  ];

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [30, 34, 30, 38],
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9,
      color: '#111827',
      lineHeight: 1.25,
    },
    footer: (currentPage, pageCount) => ({
      columns: [
        {
          text: `Щоденник підтримки · ${textOrDash(p.fullName)} · ${period.label}`,
          fontSize: 7.5,
          color: '#64748B',
          alignment: 'left',
        },
        {
          text: `Сторінка ${currentPage} з ${pageCount}`,
          fontSize: 7.5,
          color: '#64748B',
          alignment: 'right',
        },
      ],
      margin: [30, 10, 30, 0],
    }),
    content,
  };

  const safeName = (p.fullName || 'Учень').replace(/[^а-яА-ЯіІїЇєЄґҐa-zA-Z0-9_-]+/g, '_');
  const rangeSlug =
    period.startDate === period.endDate
      ? period.startDate
      : `${period.startDate}_${period.endDate}`;
  const fileName = `Звіт_PDF_${safeName}_${rangeSlug}.pdf`;

  const createdPdf = pdfMake.createPdf(docDefinition);
  const blob: Blob = await createdPdf.getBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);

  return fileName;
}
