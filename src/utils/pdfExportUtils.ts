import type { Content, CustomTableLayout, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { PdfMakeBrowserInstance } from 'pdfmake/build/pdfmake';
import {
  ADAPTATION_LABELS,
  ATTENDANCE_STATUS_META,
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_EDUCATION_LEVEL,
  DEFAULT_INSTITUTION_NAME,
  DIARY_OPTIONS,
  DYNAMICS_SPHERES,
  getDayKeyFromDate,
  SELF_EDUCATION_CATEGORIES,
  SOCIAL_EMOTIONAL_CATEGORIES,
  WEEKDAYS,
} from '../data/constants';
import type {
  AssistantJournalData,
  SectionId,
  StudentJournalBundle,
  UserRole,
} from '../types/journal';
import {
  filterDiaryDaysInPeriod,
  isDiaryLessonPopulated,
  type PdfReportPeriod,
} from './pdfReportPeriod';

function mapIdsToLabels(ids: string[], options: readonly { id: string; label: string }[]): string {
  return ids
    .map((id) => options.find((o) => o.id === id)?.label || id)
    .filter(Boolean)
    .join(', ');
}

function masteryLabel(id: string): string {
  return DIARY_OPTIONS.mastery.find((m) => m.id === id)?.label || '—';
}

function skillLevelLabel(level: string): string {
  if (level === 'mastered') return 'Засвоєна';
  if (level === 'partial') return 'Частково засвоєна';
  if (level === 'not_mastered') return 'Не засвоєна';
  return 'Не оцінено';
}

function textOrDash(val?: string | null): string {
  const cleaned = (val || '').trim();
  return cleaned.length > 0 ? cleaned : '—';
}

function formatDateUa(dateStr?: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return dateStr;
}

const TABLE_LAYOUT: CustomTableLayout = {
  hLineWidth: (i, node) => (i === 0 || i === node.table.body.length || i === 1 ? 0.75 : 0.45),
  vLineWidth: () => 0.45,
  hLineColor: (i, node) => (i === 0 || i === node.table.body.length || i === 1 ? '#94A3B8' : '#CBD5E1'),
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

function sectionTitle(title: string): Content {
  return {
    text: title,
    style: 'sectionHeading',
    margin: [0, 14, 0, 5],
    pageBreak: undefined,
  };
}

function emptyNotice(message: string): Content {
  return {
    text: message,
    fontSize: 8.5,
    italics: true,
    color: '#64748B',
    margin: [0, 2, 0, 6],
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

export interface ExportPdfOptions {
  student: StudentJournalBundle;
  assistantData?: AssistantJournalData;
  role: UserRole;
  activeSection?: SectionId;
}

/**
 * Генерує чистий друкований документ формату A4 (білий фон, чорний текст,
 * повна підтримка української кирилиці UTF-8 через шрифт Roboto) і завантажує його як .pdf файл.
 * Працює надійно в будь-якому браузері та всередині iframe без блокування window.print().
 */
export async function exportStudentToPdf({
  student,
  assistantData,
  role,
  activeSection,
}: ExportPdfOptions): Promise<string> {
  if (role !== 'admin' && role !== 'assistant') {
    throw new Error('Експорт у PDF доступний лише для асистента вчителя та адміністратора.');
  }

  const pdfMake = await getPdfMakeInstance();
  const p = student.profile;
  const isParent = false;

  const institutionName =
    assistantData?.assistant.institutionName ||
    assistantData?.assistant.schoolName ||
    DEFAULT_INSTITUTION_NAME;
  const educationLevel = assistantData?.assistant.educationLevel || DEFAULT_EDUCATION_LEVEL;
  const academicYear = assistantData?.assistant.academicYear || DEFAULT_ACADEMIC_YEAR;
  const exportDateLabel = new Date().toLocaleDateString('uk-UA');

  const content: Content[] = [];

  // Шапка документа
  content.push(
    {
      text: `${institutionName} · ${educationLevel}`,
      fontSize: 8.5,
      color: '#475569',
      alignment: 'center',
      margin: [0, 0, 0, 3],
    },
    {
      text: 'ЩОДЕННИК ПІДТРИМКИ',
      fontSize: 16,
      bold: true,
      color: '#000000',
      alignment: 'center',
      margin: [0, 0, 0, 2],
    },
    {
      text: `Робочий журнал асистента вчителя в інклюзивному класі · ${academicYear}`,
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
                p.grade ? { text: ` (${p.grade})`, color: '#334155' } : '',
              ],
              fontSize: 9.5,
              border: [false, true, false, true],
              margin: [0, 4, 0, 4],
            },
            {
              text: `Дата формування: ${exportDateLabel}`,
              fontSize: 8.5,
              color: '#475569',
              alignment: 'right',
              border: [false, true, false, true],
              margin: [0, 5, 0, 4],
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
    }
  );

  // РОЗДІЛ 4. Загальні відомості про учня з ООП
  content.push(sectionTitle('РОЗДІЛ 4. ЗАГАЛЬНІ ВІДОМОСТІ ПРО УЧНЯ З ООП'));
  const ircCombined =
    p.ircConclusionNumber || p.ircConclusionDate
      ? `${p.ircConclusionNumber ? `№ ${p.ircConclusionNumber}` : ''}${
          p.ircConclusionDate ? ` від ${formatDateUa(p.ircConclusionDate)}` : ''
        }`.trim()
      : '—';

  content.push({
    table: {
      widths: ['34%', '66%'],
      dontBreakRows: true,
      body: [
        [td('ПІБ / псевдонім учня', { bold: true }), td(textOrDash(p.fullName))],
        [td('Дата народження', { bold: true }), td(formatDateUa(p.birthDate))],
        [td('Клас', { bold: true }), td(textOrDash(p.grade))],
        [td('Класний керівник', { bold: true }), td(textOrDash(p.classTeacher))],
        [td('Асистент учителя', { bold: true }), td(textOrDash(p.assistantName))],
        [td('Висновок ІРЦ', { bold: true }), td(ircCombined)],
        [td('Категорія труднощів', { bold: true }), td(textOrDash(p.difficultyCategory))],
        [td('Рівень підтримки', { bold: true }), td(textOrDash(p.supportLevel))],
      ],
    },
    layout: TABLE_LAYOUT,
  });

  // РОЗДІЛ 5. Корекційно-розвиткові заняття
  content.push(sectionTitle('РОЗДІЛ 5. КОРЕКЦІЙНО-РОЗВИТКОВІ ЗАНЯТТЯ'));
  if (student.correctionalClasses.length > 0) {
    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: ['26%', '18%', '22%', '20%', '14%'],
        body: [
          [th('Назва заняття'), th('Фахівець'), th('ПІБ фахівця'), th('Розклад'), th('Місце')],
          ...student.correctionalClasses.map((c) => [
            td(textOrDash(c.title), { bold: true }),
            td(textOrDash(c.specialistRole)),
            td(textOrDash(c.specialistName)),
            td(textOrDash(c.schedule)),
            td(textOrDash(c.location)),
          ]),
        ],
      },
      layout: TABLE_LAYOUT,
    });
  } else {
    content.push(emptyNotice('Записи про корекційно-розвиткові заняття відсутні.'));
  }

  // РОЗДІЛИ 6 і 7 (лише для адміністратора та асистента)
  if (!isParent) {
    content.push(sectionTitle('РОЗДІЛ 6. СКЛАД КОМАНДИ ПСИХОЛОГО-ПЕДАГОГІЧНОГО СУПРОВОДУ'));
    if (student.supportTeam.length > 0) {
      content.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [24, '45%', '*'],
          body: [
            [th('№', 'center'), th('ПІБ фахівця'), th('Посада / роль')],
            ...student.supportTeam.map((m, idx) => [
              td(String(idx + 1), { alignment: 'center' }),
              td(textOrDash(m.fullName), { bold: true }),
              td(textOrDash(m.position)),
            ]),
          ],
        },
        layout: TABLE_LAYOUT,
      });
    } else {
      content.push(emptyNotice('Склад команди супроводу ще не заповнено.'));
    }

    content.push(sectionTitle('РОЗДІЛ 7. ГРАФІК ЗАСІДАНЬ КОМАНДИ СУПРОВОДУ'));
    if (student.teamMeetings.length > 0) {
      content.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [24, '*', '24%'],
          body: [
            [th('№', 'center'), th('Зміст роботи'), th('Дата / термін')],
            ...student.teamMeetings.map((m, idx) => [
              td(String(idx + 1), { alignment: 'center' }),
              td(textOrDash(m.content)),
              td(textOrDash(m.dateLabel)),
            ]),
          ],
        },
        layout: TABLE_LAYOUT,
      });
    } else {
      content.push(emptyNotice('Графік засідань команди супроводу ще не заповнено.'));
    }
  }

  // РОЗДІЛ 8. Розклад уроків
  content.push(sectionTitle('РОЗДІЛ 8. РОЗКЛАД УРОКІВ'));
  const scheduleRows: TableCell[][] = [];
  WEEKDAYS.forEach((day) => {
    const daySlots = student.schedule[day.key] || {};
    const nums = Object.keys(daySlots)
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n > 0)
      .sort((a, b) => a - b);
    nums.forEach((num) => {
      const slot = daySlots[num];
      if (slot && slot.subject.trim()) {
        scheduleRows.push([
          td(day.label, { bold: true }),
          td(String(num), { alignment: 'center' }),
          td(slot.subject),
          td(textOrDash(slot.teacher)),
          td(ADAPTATION_LABELS[slot.adaptationType] || '—'),
        ]);
      }
    });
  });

  if (scheduleRows.length > 0) {
    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: ['18%', 34, '28%', '24%', '*'],
        body: [
          [th('День'), th('Урок', 'center'), th('Предмет'), th('Учитель'), th('Адаптація / Модифікація')],
          ...scheduleRows,
        ],
      },
      layout: TABLE_LAYOUT,
    });
  } else {
    content.push(emptyNotice('Розклад уроків ще не заповнено.'));
  }

  // РОЗДІЛ 9. Облік відвідування уроків
  content.push(sectionTitle('РОЗДІЛ 9. ОБЛІК ВІДВІДУВАННЯ УРОКІВ'));
  const attendanceList = Object.values(student.attendance).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  if (attendanceList.length > 0) {
    const presentCount = attendanceList.filter((a) => a.status === 'present').length;
    const partialCount = attendanceList.filter((a) => a.status === 'partial').length;
    const illnessCount = attendanceList.filter((a) => a.status === 'absent_illness').length;
    const familyCount = attendanceList.filter((a) => a.status === 'absent_family').length;
    const otherCount = attendanceList.filter((a) => a.status === 'absent_other').length;
    const missedLessonsTotal = attendanceList.reduce((acc, a) => acc + (a.missedLessons || 0), 0);

    content.push({
      text: `Усього днів в обліку: ${attendanceList.length} · Присутній: ${presentCount} · Частково: ${partialCount} · Хвороба: ${illnessCount} · Сімейні: ${familyCount} · Інше: ${otherCount} · Пропущено уроків: ${missedLessonsTotal}`,
      fontSize: 8.5,
      color: '#334155',
      margin: [0, 0, 0, 5],
    });

    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: ['15%', '14%', '28%', 52, '*'],
        body: [
          [th('Дата'), th('Семестр'), th('Статус'), th('Проп. уроків', 'center'), th('Примітка')],
          ...attendanceList.map((a) => [
            td(formatDateUa(a.date), { bold: true }),
            td(a.semester === 1 ? 'І семестр' : 'ІІ семестр'),
            td(ATTENDANCE_STATUS_META[a.status]?.label || a.status),
            td(String(a.missedLessons ?? 0), { alignment: 'center' }),
            td(textOrDash(a.note)),
          ]),
        ],
      },
      layout: TABLE_LAYOUT,
    });
  } else {
    content.push(emptyNotice('Записи обліку відвідування відсутні.'));
  }

  // РОЗДІЛ 10. Щоденник спостережень
  content.push(sectionTitle('РОЗДІЛ 10. ЩОДЕННИК СПОСТЕРЕЖЕНЬ РОЗВИТКУ ДИТИНИ З ООП'));
  const diaryDays = Object.values(student.diary).sort((a, b) => a.date.localeCompare(b.date));
  let hasAnyDiaryContent = false;

  diaryDays.forEach((day) => {
    const filledLessons: TableCell[][] = [];
    const lessonNums = Object.keys(day.lessons || {})
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 12)
      .sort((a, b) => a - b);
    for (const num of lessonNums) {
      const l = day.lessons[num];
      if (
        l &&
        (l.subject ||
          l.topic ||
          l.mastery ||
          l.behavior.length > 0 ||
          l.learningActivity.length > 0 ||
          l.assistantInteraction.length > 0 ||
          l.comment)
      ) {
        const taskPart = mapIdsToLabels(l.taskContent, DIARY_OPTIONS.taskContent);
        const behaviorPart = mapIdsToLabels(l.behavior, DIARY_OPTIONS.behavior);
        const activityPart = mapIdsToLabels(l.learningActivity, DIARY_OPTIONS.learningActivity);
        const teacherPart = mapIdsToLabels(l.teacherInteraction, DIARY_OPTIONS.teacherInteraction);
        const assistantPart = mapIdsToLabels(l.assistantInteraction, DIARY_OPTIONS.assistantInteraction);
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

    if (filledLessons.length > 0 || day.daySummary.trim()) {
      hasAnyDiaryContent = true;
      content.push({
        text: `Дата спостереження: ${formatDateUa(day.date)}`,
        bold: true,
        fontSize: 9,
        color: '#0F172A',
        margin: [0, 6, 0, 3],
      });

      if (filledLessons.length > 0) {
        content.push({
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

      if (day.daySummary.trim()) {
        content.push({
          text: [
            { text: 'Підсумок дня: ', bold: true, color: '#334155' },
            { text: day.daySummary.trim(), color: '#111827' },
          ],
          fontSize: 8.5,
          margin: [0, 3, 0, 4],
        });
      }
    }
  });

  if (!hasAnyDiaryContent) {
    content.push(emptyNotice('Записи у щоденнику спостережень відсутні.'));
  }

  // РОЗДІЛ 11. Аналіз динаміки розвитку (І та ІІ семестр)
  ([1, 2] as const).forEach((sem) => {
    content.push(
      sectionTitle(`РОЗДІЛ 11. АНАЛІЗ ДИНАМІКИ РОЗВИТКУ (${sem === 1 ? 'І' : 'ІІ'} СЕМЕСТР)`)
    );
    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [20, '22%', '24%', '26%', '*'],
        body: [
          [
            th('№', 'center'),
            th('Сфера розвитку'),
            th('Ціль'),
            th('Очікувані результати'),
            th('Досягнутий рівень'),
          ],
          ...DYNAMICS_SPHERES.map((s) => {
            const row = student.dynamics[sem]?.[s.key];
            return [
              td(String(s.number), { alignment: 'center' }),
              td(s.title, { bold: true }),
              td(textOrDash(row?.goal)),
              td(textOrDash(row?.expectedResults)),
              td(textOrDash(row?.achievedLevel)),
            ];
          }),
        ],
      },
      layout: TABLE_LAYOUT,
    });
  });

  // РОЗДІЛ 12. Соціально-емоційний розвиток
  content.push(sectionTitle('РОЗДІЛ 12. СОЦІАЛЬНО-ЕМОЦІЙНИЙ РОЗВИТОК'));
  const socialRows: TableCell[][] = [];
  SOCIAL_EMOTIONAL_CATEGORIES.forEach((cat) => {
    cat.skills.forEach((sk, idx) => {
      socialRows.push([
        td(idx === 0 ? cat.title : '', { bold: idx === 0 }),
        td(sk.label),
        td(skillLevelLabel(student.socialEmotional[sk.id] || ''), { alignment: 'center' }),
      ]);
    });
  });
  content.push({
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ['26%', '*', '22%'],
      body: [[th('Категорія'), th('Навичка'), th('Рівень засвоєння', 'center')], ...socialRows],
    },
    layout: TABLE_LAYOUT,
  });

  // РОЗДІЛ 13. Робота з батьками
  content.push(sectionTitle('РОЗДІЛ 13. РОБОТА З БАТЬКАМИ'));
  if (student.parentWork.length > 0) {
    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [24, '15%', '28%', '*'],
        body: [
          [th('№', 'center'), th('Дата'), th('Вид діяльності'), th('Зміст / тема')],
          ...student.parentWork.map((pw, idx) => [
            td(String(idx + 1), { alignment: 'center' }),
            td(formatDateUa(pw.date)),
            td(textOrDash(pw.activityType), { bold: true }),
            td(textOrDash(pw.topic)),
          ]),
        ],
      },
      layout: TABLE_LAYOUT,
    });
  } else {
    content.push(emptyNotice('Записи про взаємодію з батьками відсутні.'));
  }

  // РОЗДІЛ 14. Приватні нотатки асистента (лише не для батьків)
  if (!isParent) {
    content.push(sectionTitle('РОЗДІЛ 14. ПРИВАТНІ НОТАТКИ АСИСТЕНТА'));
    if (student.notes.length > 0) {
      content.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ['15%', '26%', '*'],
          body: [
            [th('Дата'), th('Заголовок'), th('Зміст нотатки')],
            ...student.notes.map((n) => [
              td(formatDateUa(n.date)),
              td(textOrDash(n.title), { bold: true }),
              td(textOrDash(n.content)),
            ]),
          ],
        },
        layout: TABLE_LAYOUT,
      });
    } else {
      content.push(emptyNotice('Приватні нотатки відсутні.'));
    }

    // Додаткові розділи документації асистента (якщо експорт викликано з відповідного розділу)
    if (activeSection === 'annualPlan' && assistantData && assistantData.annualPlan.length > 0) {
      content.push(sectionTitle('РОЗДІЛ 2. РІЧНИЙ ПЛАН РОБОТИ АСИСТЕНТА ВЧИТЕЛЯ'));
      content.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [24, '*', '20%', '16%'],
          body: [
            [th('№', 'center'), th('Зміст роботи'), th('Термін'), th('Стан', 'center')],
            ...assistantData.annualPlan.map((item, idx) => [
              td(String(idx + 1), { alignment: 'center' }),
              td(textOrDash(item.content)),
              td(textOrDash(item.deadline)),
              td(item.completed ? 'Виконано' : 'У процесі', { alignment: 'center' }),
            ]),
          ],
        },
        layout: TABLE_LAYOUT,
      });
    }

    if (
      activeSection === 'selfEducation' &&
      assistantData &&
      assistantData.selfEducation.length > 0
    ) {
      content.push(sectionTitle('РОЗДІЛ 3. САМООСВІТА АСИСТЕНТА ВЧИТЕЛЯ'));
      content.push({
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ['24%', '15%', '30%', '*'],
          body: [
            [th('Напрям'), th('Дата'), th('Назва заходу / видання'), th('Деталі')],
            ...assistantData.selfEducation.map((item) => [
              td(SELF_EDUCATION_CATEGORIES[item.category] || item.category, { bold: true }),
              td(formatDateUa(item.date)),
              td(textOrDash(item.title)),
              td(textOrDash(item.details)),
            ]),
          ],
        },
        layout: TABLE_LAYOUT,
      });
    }
  }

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
    styles: {
      sectionHeading: {
        fontSize: 10,
        bold: true,
        color: '#0F172A',
      },
    },
    footer: (currentPage, pageCount) => ({
      columns: [
        {
          text: `Щоденник підтримки · ${textOrDash(p.fullName)}`,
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
  const fileName = `Щоденник_підтримки_${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`;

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
      text: `${weekdayName}, ${formatDateUa(day.date)}${attLabel}`,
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
