import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { generateSafeId } from '../../services/journalService';
import type { PrivateNote } from '../../types/journal';

interface Props {
  studentName: string;
  notes: PrivateNote[];
  readOnly: boolean;
  onSaveNote: (note: PrivateNote, isNew: boolean) => Promise<void> | void;
  onDeleteNote: (noteId: string) => Promise<void> | void;
}

export const NotesSection: React.FC<Props> = ({
  studentName,
  notes,
  readOnly,
  onSaveNote,
  onDeleteNote,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id || null);
  const [draft, setDraft] = useState<PrivateNote | null>(notes[0] || null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!selectedId && notes.length > 0) {
      setSelectedId(notes[0].id);
      setDraft(notes[0]);
    } else if (selectedId) {
      const found = notes.find((n) => n.id === selectedId);
      if (found) {
        setDraft((prev) => (prev && prev.id === found.id ? prev : found));
      } else {
        setSelectedId(notes[0]?.id || null);
        setDraft(notes[0] || null);
      }
    }
  }, [notes, selectedId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleAutosave = (nextNote: PrivateNote) => {
    if (readOnly) return;
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      try {
        await onSaveNote({ ...nextNote, updatedAt: new Date().toISOString() }, false);
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }, 1000);
  };

  const handleCreate = async () => {
    if (readOnly) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const newNote: PrivateNote = {
      id: generateSafeId('note'),
      date: new Date().toISOString().slice(0, 10),
      title: 'Нова нотатка',
      content: '',
      updatedAt: new Date().toISOString(),
    };
    try {
      await onSaveNote(newNote, true);
      setSelectedId(newNote.id);
      setDraft(newNote);
      setSaveState('saved');
    } catch {
      // Error surfaced via App cloudError banner
    }
  };

  const handleFieldChange = (field: 'date' | 'title' | 'content', value: string) => {
    if (!draft || readOnly) return;
    const updated = { ...draft, [field]: value };
    setDraft(updated);
    scheduleAutosave(updated);
  };

  const handleDelete = async (id: string) => {
    if (readOnly) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    try {
      await onDeleteNote(id);
      if (selectedId === id) {
        setSelectedId(null);
        setDraft(null);
      }
    } catch {
      // Error surfaced via App cloudError banner
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {studentName} · Приватний розділ (прихований від батьків)
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Нотатки асистента
          </h1>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={handleCreate}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Нова нотатка
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Notes List */}
        <div className="lg:col-span-4 bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          {notes.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Нотаток ще немає.
            </div>
          ) : (
            notes.map((n) => {
              const active = n.id === selectedId;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(n.id);
                    setDraft(n);
                    setSaveState('idle');
                  }}
                  className={`w-full p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent-soft'
                      : 'hover:bg-surface-subtle/60'
                  }`}
                >
                  <div
                    className={`text-xs font-mono-num ${
                      active ? 'text-accent-text font-medium' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {n.date}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                    {n.title || 'Без назви'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                    {n.content || 'Порожній запис'}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active Note Editor with Autosave */}
        <div className="lg:col-span-8 bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          {!draft ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Оберіть нотатку зі списку або створіть нову.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <input
                    type="date"
                    disabled={readOnly}
                    value={draft.date}
                    onChange={(e) => handleFieldChange('date', e.target.value)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-xs font-mono-num text-slate-800 dark:text-slate-200"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {saveState === 'saving'
                      ? 'Автозбереження...'
                      : saveState === 'saved'
                        ? 'Автоматично збережено'
                        : 'Автозбереження активне'}
                  </span>
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => handleDelete(draft.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Видалити
                  </button>
                )}
              </div>

              <input
                type="text"
                disabled={readOnly}
                value={draft.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                placeholder="Заголовок нотатки"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-base font-semibold text-slate-900 dark:text-slate-100"
              />

              <textarea
                rows={10}
                disabled={readOnly}
                value={draft.content}
                onChange={(e) => handleFieldChange('content', e.target.value)}
                placeholder="Запишіть робочі спостереження, ефективні прийоми підтримки або нагадування..."
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 leading-relaxed"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
