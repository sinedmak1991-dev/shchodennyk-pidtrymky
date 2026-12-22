import React, { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  ASSISTANT_DUTIES_BLOCKS,
  SELF_EDUCATION_CATEGORIES,
} from '../../data/constants';
import { generateSafeId } from '../../services/journalService';
import type {
  AnnualPlanItem,
  SelfEducationCategory,
  SelfEducationItem,
} from '../../types/journal';

const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 transition-colors';

const CARD_CLASS =
  'bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none';

const SELF_EDUCATION_BADGE_CLASSES: Record<SelfEducationCategory, string> = {
  courses:
    'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/30',
  webinars:
    'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-400/30',
  literature:
    'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
  publishing:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30',
};

// ============================================================================
// РОЗДІЛ 1: Посадові обов'язки асистента вчителя
// ============================================================================
export const DutiesSection: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Довідковий матеріал (прихований від батьків)
        </p>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          Посадові обов'язки асистента вчителя
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
          Основні функціональні напрями діяльності асистента вчителя у закладі загальної середньої освіти з інклюзивним навчанням.
        </p>
      </div>

      <div className="space-y-4">
        {ASSISTANT_DUTIES_BLOCKS.map((block) => (
          <section key={block.number} className={`${CARD_CLASS} p-5 sm:p-6 space-y-3`}>
            <div className="flex items-baseline gap-3">
              <span className="font-mono-num text-sm font-semibold text-accent-text">
                {block.number}
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                {block.title}
              </h2>
            </div>
            <ul className="space-y-2.5 pl-0 sm:pl-8 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {block.items.map((item, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 select-none">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// РОЗДІЛ 2: Річний план асистента
// ============================================================================
interface AnnualPlanProps {
  assistantName: string;
  items: AnnualPlanItem[];
  readOnly: boolean;
  onSaveItem: (item: AnnualPlanItem, isNew: boolean) => Promise<void> | void;
  onDeleteItem: (itemId: string) => Promise<void> | void;
}

export const AnnualPlanSection: React.FC<AnnualPlanProps> = ({
  assistantName,
  items,
  readOnly,
  onSaveItem,
  onDeleteItem,
}) => {
  const [content, setContent] = useState('');
  const [deadline, setDeadline] = useState('');

  const completedCount = items.filter((i) => i.completed).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !content.trim()) return;
    const nextItem: AnnualPlanItem = {
      id: generateSafeId('plan'),
      order: items.length + 1,
      content: content.trim(),
      deadline: deadline.trim() || 'Протягом року',
      completed: false,
    };
    try {
      await onSaveItem(nextItem, true);
      setContent('');
      setDeadline('');
    } catch {
      // Помилка збереження відображається у верхньому банері
    }
  };

  const toggleCompleted = async (item: AnnualPlanItem) => {
    if (readOnly) return;
    try {
      await onSaveItem({ ...item, completed: !item.completed }, false);
    } catch {
      // Помилка збереження відображається у верхньому банері
    }
  };

  const handleDelete = async (itemId: string) => {
    if (readOnly) return;
    try {
      await onDeleteItem(itemId);
    } catch {
      // Помилка видалення відображається у верхньому банері
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {assistantName} · Прихований від батьків
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Річний план роботи асистента
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-mono-num">
            Виконано: {completedCount} з {items.length} пунктів
          </p>
        </div>
      </div>

      {!readOnly && (
        <form
          onSubmit={handleAdd}
          className={`${CARD_CLASS} p-5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end`}
        >
          <label className="md:col-span-7 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Зміст роботи
            </span>
            <input
              type="text"
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Опишіть запланований захід або напрям роботи..."
              className={INPUT_CLASS}
            />
          </label>
          <label className="md:col-span-3 block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Термін виконання
            </span>
            <input
              type="text"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              placeholder="Напр. Жовтень 2026"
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
            Річний план ще порожній. Додайте перший пункт вище.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold w-14">№</th>
                  <th className="py-3.5 px-4 font-semibold">Зміст роботи</th>
                  <th className="py-3.5 px-4 font-semibold w-44">Термін виконання</th>
                  <th className="py-3.5 px-4 font-semibold w-32 text-center">Виконання</th>
                  {!readOnly && <th className="py-3.5 px-3 w-14" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-surface-subtle/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-num text-slate-500 dark:text-slate-400 align-top">
                      {idx + 1}
                    </td>
                    <td
                      className={`py-3.5 px-4 leading-relaxed ${
                        item.completed
                          ? 'text-slate-500 dark:text-slate-400 line-through'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.content}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 align-top whitespace-nowrap">
                      {item.deadline}
                    </td>
                    <td className="py-2 px-4 text-center align-middle">
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => toggleCompleted(item)}
                        aria-label={item.completed ? 'Позначити як невиконане' : 'Позначити як виконане'}
                        className={`min-h-[42px] min-w-[42px] mx-auto rounded-xl border flex items-center justify-center transition-colors ${
                          item.completed
                            ? 'bg-accent border-accent text-white'
                            : 'bg-surface border-slate-300 dark:border-slate-700 text-transparent hover:border-slate-400 dark:hover:border-slate-500'
                        } ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </td>
                    {!readOnly && (
                      <td className="py-2 px-3 text-right align-middle">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Видалити пункт"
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
// РОЗДІЛ 3: Самоосвіта асистента
// ============================================================================
interface SelfEducationProps {
  assistantName: string;
  items: SelfEducationItem[];
  readOnly: boolean;
  onSaveItem: (item: SelfEducationItem, isNew: boolean) => Promise<void> | void;
  onDeleteItem: (itemId: string) => Promise<void> | void;
}

export const SelfEducationSection: React.FC<SelfEducationProps> = ({
  assistantName,
  items,
  readOnly,
  onSaveItem,
  onDeleteItem,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | SelfEducationCategory>('all');
  const [category, setCategory] = useState<SelfEducationCategory>('courses');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [details, setDetails] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<SelfEducationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!pendingDeleteItem) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        setPendingDeleteItem(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [pendingDeleteItem, deleting]);

  const filtered = filterCat === 'all' ? items : items.filter((i) => i.category === filterCat);

  const resetForm = () => {
    setEditingId(null);
    setCategory('courses');
    setTitle('');
    setDate('');
    setDetails('');
  };

  const startEditing = (item: SelfEducationItem) => {
    if (readOnly) return;
    setEditingId(item.id);
    setCategory(item.category);
    setTitle(item.title);
    setDate(item.date);
    setDetails(item.details);
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !title.trim() || saving) return;
    setSaving(true);
    try {
      const isNew = editingId === null;
      await onSaveItem(
        {
          id: editingId ?? generateSafeId('edu'),
          category,
          title: title.trim(),
          date: date.trim() || new Date().toLocaleDateString('uk-UA'),
          details: details.trim(),
        },
        isNew
      );
      resetForm();
    } catch {
      // Помилка збереження відображається у верхньому банері
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDeleteItem || deleting) return;
    setDeleting(true);
    try {
      const targetId = pendingDeleteItem.id;
      await onDeleteItem(targetId);
      if (editingId === targetId) {
        resetForm();
      }
      setPendingDeleteItem(null);
    } catch {
      // Помилка видалення відображається у верхньому банері
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {assistantName} · Прихований від батьків
        </p>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          Самоосвіта асистента вчителя
        </h1>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
            filterCat === 'all'
              ? 'bg-accent border-accent text-white'
              : 'bg-surface border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-surface-subtle'
          }`}
        >
          Усі напрями ({items.length})
        </button>
        {(Object.keys(SELF_EDUCATION_CATEGORIES) as SelfEducationCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
              filterCat === cat
                ? 'bg-accent border-accent text-white'
                : 'bg-surface border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-surface-subtle'
            }`}
          >
            {SELF_EDUCATION_CATEGORIES[cat]}
          </button>
        ))}
      </div>

      {!readOnly && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className={`${CARD_CLASS} p-5 space-y-4 transition-colors ${
            editingId ? 'ring-2 ring-accent/25 border-accent-border' : ''
          }`}
        >
          {editingId && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
              <span className="text-xs font-semibold text-accent-text">
                Редагування запису самоосвіти
              </span>
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Скасувати
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <label className="md:col-span-4 block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Напрям самоосвіти
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SelfEducationCategory)}
                className={`${INPUT_CLASS} px-3`}
              >
                {(Object.keys(SELF_EDUCATION_CATEGORIES) as SelfEducationCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {SELF_EDUCATION_CATEGORIES[cat]}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-5 block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Назва курсу / вебінару / публікації / літератури
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Назва заходу або джерела"
                className={INPUT_CLASS}
              />
            </label>
            <label className="md:col-span-3 block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Дата / період
              </span>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="Напр. 15.11.2026"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="flex flex-col sm:flex-row gap-3.5 items-end">
            <label className="flex-1 w-full block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Сертифікат, обсяг годин або короткий висновок
              </span>
              <input
                type="text"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Номер сертифіката, кількість годин, практичний результат..."
                className={INPUT_CLASS}
              />
            </label>
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-surface-subtle/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Скасувати
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                {editingId ? (
                  <>
                    <Check className="w-4 h-4" />
                    Зберегти зміни
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Додати запис
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            У вибраній категорії записів ще немає.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold w-56">Напрям</th>
                  <th className="py-3.5 px-4 font-semibold">Назва</th>
                  <th className="py-3.5 px-4 font-semibold w-32">Дата</th>
                  <th className="py-3.5 px-4 font-semibold">Деталі / Сертифікат</th>
                  {!readOnly && (
                    <th className="py-3.5 px-4 font-semibold w-28 text-right">Дії</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.map((item) => {
                  const isBeingEdited = editingId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isBeingEdited
                          ? 'bg-accent-soft/45'
                          : 'hover:bg-surface-subtle/60'
                      }`}
                    >
                      <td className="py-3.5 px-4 align-top">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium leading-snug ${SELF_EDUCATION_BADGE_CLASSES[item.category]}`}
                        >
                          {SELF_EDUCATION_CATEGORIES[item.category]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 align-top">
                        {item.title}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600 dark:text-slate-400 align-top whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 align-top">
                        {item.details || '—'}
                      </td>
                      {!readOnly && (
                        <td className="py-2 px-3 text-right align-top whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => startEditing(item)}
                              title="Редагувати запис"
                              aria-label="Редагувати запис"
                              className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                                isBeingEdited
                                  ? 'bg-accent-soft text-accent-text'
                                  : 'text-slate-400 hover:text-accent-text hover:bg-accent-soft'
                              }`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteItem(item)}
                              title="Видалити запис"
                              aria-label="Видалити запис"
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lightweight Delete Confirmation Modal */}
      {pendingDeleteItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
          onClick={() => {
            if (!deleting) setPendingDeleteItem(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="self-edu-delete-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-surface border border-slate-200/80 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <div className="space-y-1.5">
              <h2
                id="self-edu-delete-title"
                className="text-base font-bold text-slate-900 dark:text-slate-50"
              >
                Видалити запис самоосвіти?
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Запис «<span className="font-medium text-slate-900 dark:text-slate-200">{pendingDeleteItem.title}</span>» буде остаточно видалено зі списку.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDeleteItem(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-surface-subtle/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                Скасувати
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {deleting ? 'Видалення...' : 'Видалити'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

