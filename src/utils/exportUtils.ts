import {
  ADAPTATION_LABELS,
  ATTENDANCE_STATUS_META,
  DIARY_OPTIONS,
  DYNAMICS_SPHERES,
  SOCIAL_EMOTIONAL_CATEGORIES,
  WEEKDAYS,
} from '../data/constants';
import type { StudentJournalBundle, UserRole } from '../types/journal';

/**
 * Безпечне екранування клітинок CSV із захистом від CSV / Formula Injection
 * (нейтралізує значення, що починаються з =, +, -, @, табуляції або CR)
 * та коректним екрануванням роздільників і лапок для Excel.
 */
export function escapeCsvCell(value: unknown): string {
  const normalized = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[ \t\r]*[=+\-@]|^[\t\r]/.test(normalized)
    ? `'${normalized}`
    : normalized;
  if (
    neutralized.includes(';') ||
    neutralized.includes('"') ||
    neutralized.includes(',') ||
    neutralized !== normalized
  ) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function mapIdsToLabels(ids: string[], options: readonly { id: string; label: string }[]): string {
  return ids
    .map((id) => options.find((o) => o.id === id)?.label || id)
    .filter(Boolean)
    .join(', ');
}

function masteryLabel(id: string): string {
  return DIARY_OPTIONS.mastery.find((m) => m.id === id)?.label || '';
}

function skillLevelLabel(level: string): string {
  if (level === 'mastered') return 'Засвоєна';
  if (level === 'partial') return 'Частково засвоєна';
  if (level === 'not_mastered') return 'Не засвоєна';
  return 'Не оцінено';
}

/**
 * Експорт повної резервної копії даних вибраного учня у CSV (Excel)
 * з UTF-8 BOM (\uFEFF) та роздільником ";" для коректного відображення кирилиці в Excel.
 */
export function exportStudentToCsv(student: StudentJournalBundle, role: UserRole) {
  const rows: string[][] = [];
  const p = student.profile;

  rows.push(['ЩОДЕННИК ПІДТРИМКИ — РЕЗЕРВНА КОПІЯ ДАНИХ УЧНЯ']);
  rows.push(['Дата експорту', new Date().toLocaleDateString('uk-UA')]);
  rows.push([]);

  // 1. Загальні відомості
  rows.push(['РОЗДІЛ 4. ЗАГАЛЬНІ ВІДОМОСТІ ПРО УЧНЯ З ООП']);
  rows.push(['Поле', 'Значення']);
  rows.push(['ПІБ / псевдонім учня', p.fullName]);
  rows.push(['Дата народження', p.birthDate]);
  rows.push(['Клас', p.grade]);
  rows.push(['Класний керівник', p.classTeacher]);
  rows.push(['Асистент учителя', p.assistantName]);
  rows.push(['№ висновку ІРЦ', p.ircConclusionNumber]);
  rows.push(['Дата висновку ІРЦ', p.ircConclusionDate]);
  rows.push(['Категорія труднощів', p.difficultyCategory]);
  rows.push(['Рівень підтримки', p.supportLevel]);
  rows.push([]);

  // 2. Корекційно-розвиткові заняття
  rows.push(['РОЗДІЛ 5. КОРЕКЦІЙНО-РОЗВИТКОВІ ЗАНЯТТЯ']);
  rows.push(['Назва заняття', 'Посада фахівця', 'ПІБ фахівця', 'Розклад', 'Місце проведення']);
  student.correctionalClasses.forEach((c) => {
    rows.push([c.title, c.specialistRole, c.specialistName, c.schedule, c.location]);
  });
  rows.push([]);

  // 3. Команда супроводу та засідання (тільки не для батьків)
  if (role !== 'parent') {
    rows.push(['РОЗДІЛ 6. СКЛАД КОМАНДИ ПСИХОЛОГО-ПЕДАГОГІЧНОГО СУПРОВОДУ']);
    rows.push(['№', 'ПІБ', 'Посада']);
    student.supportTeam.forEach((m, i) => {
      rows.push([String(i + 1), m.fullName, m.position]);
    });
    rows.push([]);

    rows.push(['РОЗДІЛ 7. ГРАФІК ЗАСІДАНЬ КОМАНДИ СУПРОВОДУ']);
    rows.push(['№', 'Зміст роботи', 'Дата / місяць']);
    student.teamMeetings.forEach((m, i) => {
      rows.push([String(i + 1), m.content, m.dateLabel]);
    });
    rows.push([]);
  }

  // 4. Розклад уроків
  rows.push(['РОЗДІЛ 8. РОЗКЛАД УРОКІВ']);
  rows.push(['День', 'Урок №', 'Предмет', 'Учитель', 'Адаптація / Модифікація']);
  WEEKDAYS.forEach((day) => {
    const daySlots = student.schedule[day.key] || {};
    const lessonNums = Object.keys(daySlots)
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n > 0)
      .sort((a, b) => a - b);
    for (const lessonNum of lessonNums) {
      const slot = daySlots[lessonNum];
      if (slot && slot.subject) {
        rows.push([
          day.label,
          String(lessonNum),
          slot.subject,
          slot.teacher,
          ADAPTATION_LABELS[slot.adaptationType] || '',
        ]);
      }
    }
  });
  rows.push([]);

  // 5. Облік відвідування
  rows.push(['РОЗДІЛ 9. ОБЛІК ВІДВІДУВАННЯ УРОКІВ']);
  rows.push(['Дата', 'Семестр', 'Статус', 'Пропущено уроків', 'Примітка']);
  Object.values(student.attendance)
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((a) => {
      rows.push([
        a.date,
        a.semester === 1 ? 'І семестр' : 'ІІ семестр',
        ATTENDANCE_STATUS_META[a.status]?.label || a.status,
        String(a.missedLessons),
        a.note,
      ]);
    });
  rows.push([]);

  // 6. Щоденник спостережень
  rows.push(['РОЗДІЛ 10. ЩОДЕННИК СПОСТЕРЕЖЕНЬ РОЗВИТКУ ДИТИНИ З ООП']);
  rows.push([
    'Дата',
    'Урок №',
    'Предмет',
    'Тема',
    'Зміст завдань',
    'Поведінка',
    'Навчальна діяльність',
    'Засвоєння матеріалу',
    'Взаємодія з вчителем',
    'Взаємодія з асистентом',
    'Взаємодія з однокласниками',
    'Коментар',
  ]);
  Object.values(student.diary)
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((day) => {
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
          rows.push([
            day.date,
            String(num),
            l.subject,
            l.topic,
            mapIdsToLabels(l.taskContent, DIARY_OPTIONS.taskContent),
            mapIdsToLabels(l.behavior, DIARY_OPTIONS.behavior),
            mapIdsToLabels(l.learningActivity, DIARY_OPTIONS.learningActivity),
            masteryLabel(l.mastery),
            mapIdsToLabels(l.teacherInteraction, DIARY_OPTIONS.teacherInteraction),
            mapIdsToLabels(l.assistantInteraction, DIARY_OPTIONS.assistantInteraction),
            mapIdsToLabels(l.peerInteraction, DIARY_OPTIONS.peerInteraction),
            l.comment,
          ]);
        }
      }
      if (day.daySummary) {
        rows.push([day.date, 'Підсумок дня', day.daySummary]);
      }
    });
  rows.push([]);

  // 7. Аналіз динаміки розвитку
  ([1, 2] as const).forEach((sem) => {
    rows.push([`РОЗДІЛ 11. АНАЛІЗ ДИНАМІКИ РОЗВИТКУ (${sem === 1 ? 'І' : 'ІІ'} СЕМЕСТР)`]);
    rows.push(['№', 'Сфера розвитку', 'Ціль', 'Очікувані результати', 'Рівень досягнутих результатів']);
    DYNAMICS_SPHERES.forEach((s) => {
      const row = student.dynamics[sem]?.[s.key];
      rows.push([
        String(s.number),
        s.title,
        row?.goal || '',
        row?.expectedResults || '',
        row?.achievedLevel || '',
      ]);
    });
    rows.push([]);
  });

  // 8. Соціально-емоційний розвиток
  rows.push(['РОЗДІЛ 12. СОЦІАЛЬНО-ЕМОЦІЙНИЙ РОЗВИТОК']);
  rows.push(['Категорія', 'Навичка', 'Рівень засвоєння']);
  SOCIAL_EMOTIONAL_CATEGORIES.forEach((cat) => {
    cat.skills.forEach((sk) => {
      rows.push([cat.title, sk.label, skillLevelLabel(student.socialEmotional[sk.id] || '')]);
    });
  });
  rows.push([]);

  // 9. Робота з батьками
  rows.push(['РОЗДІЛ 13. РОБОТА З БАТЬКАМИ']);
  rows.push(['№', 'Дата', 'Вид діяльності', 'Зміст / тема']);
  student.parentWork.forEach((pw, idx) => {
    rows.push([String(idx + 1), pw.date, pw.activityType, pw.topic]);
  });

  // 10. Нотатки (тільки не для батьків)
  if (role !== 'parent') {
    rows.push([]);
    rows.push(['РОЗДІЛ 14. ПРИВАТНІ НОТАТКИ АСИСТЕНТА']);
    rows.push(['Дата', 'Заголовок', 'Зміст']);
    student.notes.forEach((n) => {
      rows.push([n.date, n.title, n.content]);
    });
  }

  const csvBody = rows.map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = p.fullName.replace(/[^а-яА-ЯіІїЇєЄґҐa-zA-Z0-9_-]+/g, '_');
  link.href = url;
  link.setAttribute(
    'download',
    `Щоденник_підтримки_${safeName}_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
