import React from 'react';
import {
  ADAPTATION_LABELS,
  DIARY_OPTIONS,
  DYNAMICS_SPHERES,
  SOCIAL_EMOTIONAL_CATEGORIES,
  WEEKDAYS,
} from '../data/constants';
import { computeAttendanceStats } from '../services/journalService';
import type { AssistantJournalData, StudentJournalBundle, UserRole } from '../types/journal';

interface Props {
  student: StudentJournalBundle | null;
  assistantData?: AssistantJournalData;
  role: UserRole;
}

function labelsOf(ids: string[], list: readonly { id: string; label: string }[]): string {
  return ids.map((id) => list.find((o) => o.id === id)?.label || id).join(', ');
}

function skillLabel(v: string): string {
  if (v === 'mastered') return 'Засвоєна';
  if (v === 'partial') return 'Частково засвоєна';
  if (v === 'not_mastered') return 'Не засвоєна';
  return '—';
}

export const PrintJournalView: React.FC<Props> = ({ student, assistantData, role }) => {
  if (!student || (role !== 'admin' && role !== 'assistant')) return null;
  const p = student.profile;
  const attStats = computeAttendanceStats(student.attendance);
  const diaryEntries = Object.values(student.diary).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="print-only text-slate-900 bg-white space-y-6">
      {/* Formal Paper Journal Title Header */}
      <div className="border-b-2 border-slate-900 pb-3 text-center space-y-1">
        <div className="text-xs uppercase tracking-wider text-slate-600">
          {assistantData?.assistant.institutionName
            ? assistantData.assistant.educationLevel
              ? `${assistantData.assistant.institutionName} (${assistantData.assistant.educationLevel})`
              : assistantData.assistant.institutionName
            : assistantData?.assistant.schoolName || 'Заклад загальної середньої освіти'}
        </div>
        <h1 className="text-xl font-bold">
          ЩОДЕННИК ПІДТРИМКИ
        </h1>
        <div className="text-xs font-medium text-slate-700">
          Супровід асистента вчителя інклюзивного навчання
        </div>
        <div className="text-xs text-slate-600">
          Навчальний рік: {assistantData?.assistant.academicYear || '2026–2027 н.р.'} · Дата друку:{' '}
          {new Date().toLocaleDateString('uk-UA')}
        </div>
      </div>

      {/* Section 4: Student Profile */}
      <section className="space-y-2 print-avoid-break">
        <h2 className="text-sm font-bold uppercase">
          Загальні відомості про учня з особливими освітніми потребами
        </h2>
        <table>
          <tbody>
            <tr>
              <th className="w-1/3">ПІБ / псевдонім учня</th>
              <td>{p.fullName}</td>
            </tr>
            <tr>
              <th>Дата народження / Клас</th>
              <td>
                {p.birthDate || '—'} · {p.grade} клас
              </td>
            </tr>
            <tr>
              <th>Класний керівник / Асистент учителя</th>
              <td>
                {p.classTeacher || '—'} / {p.assistantName || '—'}
              </td>
            </tr>
            <tr>
              <th>Висновок ІРЦ</th>
              <td>
                {[p.ircConclusionNumber?.trim(), p.ircConclusionDate?.trim()]
                  .filter(Boolean)
                  .join(' від ') || '—'}
              </td>
            </tr>
            <tr>
              <th>Категорія труднощів</th>
              <td>{p.difficultyCategory || '—'}</td>
            </tr>
            <tr>
              <th>Рівень підтримки</th>
              <td>{p.supportLevel || '—'}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 5: Correctional Classes */}
      {student.correctionalClasses.length > 0 && (
        <section className="space-y-2 print-avoid-break">
          <h2 className="text-sm font-bold uppercase">
            Психолого-педагогічні та корекційно-розвиткові заняття
          </h2>
          <table>
            <thead>
              <tr>
                <th>Назва заняття</th>
                <th>Фахівець</th>
                <th>Розклад</th>
                <th>Місце</th>
              </tr>
            </thead>
            <tbody>
              {student.correctionalClasses.map((c) => (
                <tr key={c.id}>
                  <td>{c.title}</td>
                  <td>
                    {c.specialistRole} — {c.specialistName}
                  </td>
                  <td>{c.schedule}</td>
                  <td>{c.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Section 8: Weekly Schedule */}
      <section className="space-y-2 print-avoid-break">
        <h2 className="text-sm font-bold uppercase">Розклад уроків (Пн–Пт)</h2>
        <table>
          <thead>
            <tr>
              <th className="w-8">№</th>
              {WEEKDAYS.map((d) => (
                <th key={d.key}>{d.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(() => {
              const maxPrintLessons = WEEKDAYS.reduce((max, d) => {
                const nums = Object.entries(student.schedule[d.key] || {})
                  .filter(([, slot]) => slot && slot.subject && slot.subject.trim())
                  .map(([k]) => Number(k))
                  .filter((n) => !Number.isNaN(n) && n > 0);
                return Math.max(max, nums.length > 0 ? Math.max(...nums) : 0);
              }, 0);
              const lessonNumbers = Array.from({ length: maxPrintLessons }, (_, i) => i + 1);
              return lessonNumbers.map((num) => (
                <tr key={num}>
                  <td>{num}</td>
                  {WEEKDAYS.map((d) => {
                    const slot = student.schedule[d.key]?.[num];
                    return (
                      <td key={d.key}>
                        {slot?.subject ? (
                          <div>
                            <div className="font-semibold">{slot.subject}</div>
                            {slot.adaptationType !== 'none' && (
                              <div className="text-[9pt]">{ADAPTATION_LABELS[slot.adaptationType]}</div>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                    );
                  })}
                </tr>
              ));
            })()}
          </tbody>
        </table>
      </section>

      {/* Section 9: Attendance Summary */}
      <section className="space-y-2 print-avoid-break">
        <h2 className="text-sm font-bold uppercase">Підсумки обліку відвідування</h2>
        <table>
          <thead>
            <tr>
              <th>Період</th>
              <th>Присутніх днів</th>
              <th>Пропущено днів</th>
              <th>Частково відвідано</th>
              <th>Пропущено уроків</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>І семестр</td>
              <td>{attStats.sem1.presentDays}</td>
              <td>{attStats.sem1.absentDays}</td>
              <td>{attStats.sem1.partialDays}</td>
              <td>{attStats.sem1.missedLessons}</td>
            </tr>
            <tr>
              <td>ІІ семестр</td>
              <td>{attStats.sem2.presentDays}</td>
              <td>{attStats.sem2.absentDays}</td>
              <td>{attStats.sem2.partialDays}</td>
              <td>{attStats.sem2.missedLessons}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 10: Observation Diary */}
      {diaryEntries.length > 0 && (
        <section className="space-y-3 print-break-before">
          <h2 className="text-sm font-bold uppercase">
            Щоденник спостережень розвитку дитини з ООП
          </h2>
          {diaryEntries.map((day) => (
            <div key={day.date} className="space-y-1.5 print-avoid-break">
              <div className="text-xs font-bold">Дата: {day.date}</div>
              <table>
                <thead>
                  <tr>
                    <th className="w-8">№</th>
                    <th>Предмет / Тема</th>
                    <th>Зміст та засвоєння</th>
                    <th>Поведінка та діяльність</th>
                    <th>Взаємодія (вчитель / асистент / учні)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(day.lessons || {})
                    .map(Number)
                    .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 12)
                    .sort((a, b) => a - b)
                    .map((num) => {
                      const l = day.lessons[num];
                      if (
                        !l ||
                        (!l.subject &&
                          !l.topic &&
                          !l.mastery &&
                          l.behavior.length === 0 &&
                          l.learningActivity.length === 0 &&
                          !l.comment)
                      ) {
                        return null;
                      }
                      const mastery = DIARY_OPTIONS.mastery.find((m) => m.id === l.mastery)?.label || '—';
                      return (
                      <tr key={num}>
                        <td>{num}</td>
                        <td>
                          <strong>{l.subject}</strong>
                          {l.topic ? ` — ${l.topic}` : ''}
                        </td>
                        <td>
                          {labelsOf(l.taskContent, DIARY_OPTIONS.taskContent) || 'Загальна'}; Засвоєння: {mastery}
                        </td>
                        <td>
                          {[
                            labelsOf(l.behavior, DIARY_OPTIONS.behavior),
                            labelsOf(l.learningActivity, DIARY_OPTIONS.learningActivity),
                          ]
                            .filter(Boolean)
                            .join('; ') || '—'}
                        </td>
                        <td>
                          {[
                            labelsOf(l.teacherInteraction, DIARY_OPTIONS.teacherInteraction),
                            labelsOf(l.assistantInteraction, DIARY_OPTIONS.assistantInteraction),
                            labelsOf(l.peerInteraction, DIARY_OPTIONS.peerInteraction),
                          ]
                            .filter(Boolean)
                            .join('; ') || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {day.daySummary && (
                <div className="text-xs">
                  <strong>Підсумок дня:</strong> {day.daySummary}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Section 11: Dynamics (Semester 1 & Semester 2) */}
      {([1, 2] as const).map((sem) => (
        <section
          key={sem}
          className={`space-y-3 ${sem === 1 ? 'print-break-before' : 'print-avoid-break'}`}
        >
          <h2 className="text-sm font-bold uppercase">
            Аналіз динаміки розвитку ({sem === 1 ? 'І' : 'ІІ'} семестр)
          </h2>
          <table>
            <thead>
              <tr>
                <th>Сфера розвитку</th>
                <th>Ціль</th>
                <th>Очікувані результати</th>
                <th>Рівень досягнутих результатів</th>
              </tr>
            </thead>
            <tbody>
              {DYNAMICS_SPHERES.map((s) => {
                const row = student.dynamics[sem]?.[s.key];
                return (
                  <tr key={s.key}>
                    <td>{s.title}</td>
                    <td>{row?.goal || '—'}</td>
                    <td>{row?.expectedResults || '—'}</td>
                    <td>{row?.achievedLevel || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      {/* Section 12: Social-Emotional */}
      <section className="space-y-2 print-avoid-break">
        <h2 className="text-sm font-bold uppercase">Соціально-емоційний розвиток</h2>
        <table>
          <thead>
            <tr>
              <th>Категорія</th>
              <th>Навичка</th>
              <th className="w-40">Оцінка</th>
            </tr>
          </thead>
          <tbody>
            {SOCIAL_EMOTIONAL_CATEGORIES.flatMap((cat) =>
              cat.skills.map((sk) => (
                <tr key={sk.id}>
                  <td>{cat.title}</td>
                  <td>{sk.label}</td>
                  <td>{skillLabel(student.socialEmotional[sk.id] || '')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Section 13: Parent Work */}
      {student.parentWork.length > 0 && (
        <section className="space-y-2 print-avoid-break">
          <h2 className="text-sm font-bold uppercase">Робота з батьками</h2>
          <table>
            <thead>
              <tr>
                <th className="w-8">№</th>
                <th className="w-24">Дата</th>
                <th className="w-40">Вид діяльності</th>
                <th>Зміст / тема</th>
              </tr>
            </thead>
            <tbody>
              {student.parentWork.map((item, idx) => (
                <tr key={item.id}>
                  <td>{idx + 1}</td>
                  <td>{item.date}</td>
                  <td>{item.activityType}</td>
                  <td>{item.topic}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Assistant/admin-only support team section */}
      {student.supportTeam.length > 0 && (
        <section className="space-y-2 print-avoid-break">
          <h2 className="text-sm font-bold uppercase">Склад команди психолого-педагогічного супроводу</h2>
          <table>
            <thead>
              <tr>
                <th className="w-8">№</th>
                <th>ПІБ</th>
                <th>Посада</th>
              </tr>
            </thead>
            <tbody>
              {student.supportTeam.map((m, idx) => (
                <tr key={m.id}>
                  <td>{idx + 1}</td>
                  <td>{m.fullName}</td>
                  <td>{m.position}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};
