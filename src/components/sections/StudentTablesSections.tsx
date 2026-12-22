import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { generateSafeId } from '../../services/journalService';
import type {
  CorrectionalClass,
  ParentWorkItem,
  SupportTeamMember,
  TeamMeeting,
} from '../../types/journal';

const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 transition-colors';

const CARD_CLASS =
  'bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none';

// ============================================================================
// РОЗДІЛ 5: Психолого-педагогічні та корекційно-розвиткові заняття
// ============================================================================
interface CorrectionalProps {
  studentName: string;
  items: CorrectionalClass[];
  readOnly: boolean;
  onSaveItem: (item: CorrectionalClass, isNew: boolean) => Promise<void> | void;
  onDeleteItem: (id: string) => Promise<void> | void;
}

export const CorrectionalClassesSection: React.FC<CorrectionalProps> = ({
  studentName,
  items,
  readOnly,
  onSaveItem,
  onDeleteItem,
}) => {
  const [title, setTitle] = useState('');
  const [specialistRole, setSpecialistRole] = useState('');
  const [specialistName, setSpecialistName] = useState('');
  const [schedule, setSchedule] = useState('');
  const [location, setLocation] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !title.trim()) return;
    try {
      await onSaveItem(
        {
          id: generateSafeId('corr'),
          title: title.trim(),
          specialistRole: specialistRole.trim(),
          specialistName: specialistName.trim(),
          schedule: schedule.trim(),
          location: location.trim(),
        },
        true
      );
      setTitle('');
      setSpecialistRole('');
      setSpecialistName('');
      setSchedule('');
      setLocation('');
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  const handleDelete = async (id: string) => {
    if (readOnly) return;
    try {
      await onDeleteItem(id);
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {studentName}
        </p>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          Психолого-педагогічні та корекційно-розвиткові заняття
        </h1>
      </div>

      {!readOnly && (
        <form onSubmit={handleAdd} className={`${CARD_CLASS} p-5 space-y-4`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Назва заняття
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Напр. Корекція розвитку мовлення"
                className={INPUT_CLASS}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Посада фахівця
              </span>
              <input
                type="text"
                value={specialistRole}
                onChange={(e) => setSpecialistRole(e.target.value)}
                placeholder="Учитель-логопед / Психолог"
                className={INPUT_CLASS}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                ПІБ фахівця
              </span>
              <input
                type="text"
                value={specialistName}
                onChange={(e) => setSpecialistName(e.target.value)}
                placeholder="Прізвище Ім'я По батькові"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <label className="md:col-span-5 block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Розклад проведення
              </span>
              <input
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Напр. Вівторок, Четвер · 13:15–13:45"
                className={INPUT_CLASS}
              />
            </label>
            <label className="md:col-span-5 block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Місце проведення
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Напр. Ресурсна кімната №108"
                className={INPUT_CLASS}
              />
            </label>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Додати
              </button>
            </div>
          </div>
        </form>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Корекційно-розвиткові заняття ще не додано.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold">Назва заняття</th>
                  <th className="py-3.5 px-4 font-semibold">Фахівець (посада, ПІБ)</th>
                  <th className="py-3.5 px-4 font-semibold">Розклад</th>
                  <th className="py-3.5 px-4 font-semibold">Місце проведення</th>
                  {!readOnly && <th className="py-3.5 px-3 w-14" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {item.title}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-900 dark:text-slate-100">{item.specialistName || '—'}</div>
                      {item.specialistRole && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">{item.specialistRole}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {item.schedule || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                      {item.location || '—'}
                    </td>
                    {!readOnly && (
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Видалити заняття"
                          className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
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

// ============================================================================
// РОЗДІЛ 6: Склад команди психолого-педагогічного супроводу
// ============================================================================
interface SupportTeamProps {
  studentName: string;
  items: SupportTeamMember[];
  readOnly: boolean;
  onSaveItem: (item: SupportTeamMember, isNew: boolean) => Promise<void> | void;
  onDeleteItem: (id: string) => Promise<void> | void;
}

export const SupportTeamSection: React.FC<SupportTeamProps> = ({
  studentName,
  items,
  readOnly,
  onSaveItem,
  onDeleteItem,
}) => {
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !fullName.trim()) return;
    try {
      await onSaveItem(
        {
          id: generateSafeId('team'),
          order: items.length + 1,
          fullName: fullName.trim(),
          position: position.trim() || 'Член команди супроводу',
        },
        true
      );
      setFullName('');
      setPosition('');
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  const handleDelete = async (id: string) => {
    if (readOnly) return;
    try {
      await onDeleteItem(id);
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {studentName}
        </p>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          Склад команди психолого-педагогічного супроводу
        </h1>
      </div>

      {!readOnly && (
        <form
          onSubmit={handleAdd}
          className={`${CARD_CLASS} p-5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end`}
        >
          <label className="md:col-span-5 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">ПІБ</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Прізвище Ім'я По батькові"
              className={INPUT_CLASS}
            />
          </label>
          <label className="md:col-span-5 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Посада / роль у команді</span>
            <input
              type="text"
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Напр. Практичний психолог"
              className={INPUT_CLASS}
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Додати
            </button>
          </div>
        </form>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Склад команди супроводу ще не заповнено.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold w-14">№</th>
                  <th className="py-3.5 px-4 font-semibold">ПІБ</th>
                  <th className="py-3.5 px-4 font-semibold">Посада</th>
                  {!readOnly && <th className="py-3.5 px-3 w-14" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((m, idx) => (
                  <tr key={m.id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono-num text-slate-500 dark:text-slate-400">{idx + 1}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">{m.fullName}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">{m.position}</td>
                    {!readOnly && (
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDelete(m.id)}
                          aria-label="Видалити учасника"
                          className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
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

// ============================================================================
// РОЗДІЛ 7: Графік засідань команди супроводу
// ============================================================================
interface TeamMeetingsProps {
  studentName: string;
  items: TeamMeeting[];
  readOnly: boolean;
  onSaveItem: (item: TeamMeeting, isNew: boolean) => Promise<void> | void;
  onDeleteItem: (id: string) => Promise<void> | void;
}

export const TeamMeetingsSection: React.FC<TeamMeetingsProps> = ({
  studentName,
  items,
  readOnly,
  onSaveItem,
  onDeleteItem,
}) => {
  const [content, setContent] = useState('');
  const [dateLabel, setDateLabel] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !content.trim()) return;
    try {
      await onSaveItem(
        {
          id: generateSafeId('meet'),
          order: items.length + 1,
          content: content.trim(),
          dateLabel: dateLabel.trim() || 'За графіком',
        },
        true
      );
      setContent('');
      setDateLabel('');
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  const handleDelete = async (id: string) => {
    if (readOnly) return;
    try {
      await onDeleteItem(id);
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {studentName}
        </p>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          Графік засідань команди супроводу
        </h1>
      </div>

      {!readOnly && (
        <form
          onSubmit={handleAdd}
          className={`${CARD_CLASS} p-5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end`}
        >
          <label className="md:col-span-7 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Зміст роботи / порядок денний
            </span>
            <input
              type="text"
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Напр. Моніторинг ІПР за І семестр"
              className={INPUT_CLASS}
            />
          </label>
          <label className="md:col-span-3 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Дата / місяць
            </span>
            <input
              type="text"
              required
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              placeholder="Напр. 18.12.2026 або Березень"
              className={INPUT_CLASS}
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Додати
            </button>
          </div>
        </form>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Засідання команди ще не заплановано.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold w-14">№</th>
                  <th className="py-3.5 px-4 font-semibold">Зміст роботи</th>
                  <th className="py-3.5 px-4 font-semibold w-44">Дата / місяць</th>
                  {!readOnly && <th className="py-3.5 px-3 w-14" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((m, idx) => (
                  <tr key={m.id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono-num text-slate-500 dark:text-slate-400 align-top">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 text-slate-900 dark:text-slate-100 leading-relaxed">
                      {m.content}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-slate-600 dark:text-slate-400 align-top whitespace-nowrap">
                      {m.dateLabel}
                    </td>
                    {!readOnly && (
                      <td className="py-2 px-3 text-right align-top">
                        <button
                          type="button"
                          onClick={() => void handleDelete(m.id)}
                          aria-label="Видалити засідання"
                          className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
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

// ============================================================================
// РОЗДІЛ 13: Робота з батьками
// ============================================================================
interface ParentWorkProps {
  studentName: string;
  items: ParentWorkItem[];
  readOnly: boolean;
  onSaveItem: (item: ParentWorkItem, isNew: boolean) => Promise<void> | void;
  onDeleteItem: (id: string) => Promise<void> | void;
}

export const ParentWorkSection: React.FC<ParentWorkProps> = ({
  studentName,
  items,
  readOnly,
  onSaveItem,
  onDeleteItem,
}) => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [activityType, setActivityType] = useState('');
  const [topic, setTopic] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !topic.trim()) return;
    try {
      await onSaveItem(
        {
          id: generateSafeId('pw'),
          order: items.length + 1,
          date: date || new Date().toISOString().slice(0, 10),
          activityType: activityType.trim() || 'Індивідуальна бесіда',
          topic: topic.trim(),
        },
        true
      );
      setActivityType('');
      setTopic('');
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  const handleDelete = async (id: string) => {
    if (readOnly) return;
    try {
      await onDeleteItem(id);
    } catch {
      // Помилка відображається у верхньому банері
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {studentName}
        </p>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          Робота з батьками
        </h1>
      </div>

      {!readOnly && (
        <form
          onSubmit={handleAdd}
          className={`${CARD_CLASS} p-5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end`}
        >
          <label className="md:col-span-2 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Дата</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${INPUT_CLASS} px-3 font-mono-num`}
            />
          </label>
          <label className="md:col-span-3 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Вид діяльності</span>
            <input
              type="text"
              required
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              placeholder="Бесіда / Консультація"
              className={INPUT_CLASS}
            />
          </label>
          <label className="md:col-span-5 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Зміст / тема</span>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ключові питання та домовленості..."
              className={INPUT_CLASS}
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Додати
            </button>
          </div>
        </form>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Записів про співпрацю з батьками ще немає.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold w-14">№</th>
                  <th className="py-3.5 px-4 font-semibold w-32">Дата</th>
                  <th className="py-3.5 px-4 font-semibold w-52">Вид діяльності</th>
                  <th className="py-3.5 px-4 font-semibold">Зміст / тема</th>
                  {!readOnly && <th className="py-3.5 px-3 w-14" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono-num text-slate-500 dark:text-slate-400 align-top">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-slate-700 dark:text-slate-300 align-top whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 align-top">
                      {item.activityType}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.topic}
                    </td>
                    {!readOnly && (
                      <td className="py-2 px-3 text-right align-top">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Видалити запис"
                          className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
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
