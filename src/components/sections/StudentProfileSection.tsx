import React, { useEffect, useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { DIFFICULTY_CATEGORY_OPTIONS, SUPPORT_LEVEL_OPTIONS } from '../../data/constants';
import type { StudentProfile } from '../../types/journal';

interface Props {
  profile: StudentProfile;
  readOnly: boolean;
  canDelete?: boolean;
  onSaveProfile: (next: StudentProfile) => Promise<void> | void;
  onRequestDelete?: () => void;
}

const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-85 transition-colors';

export const StudentProfileSection: React.FC<Props> = ({
  profile,
  readOnly,
  canDelete = false,
  onSaveProfile,
  onRequestDelete,
}) => {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(profile);
    setSavedNotice(false);
  }, [profile]);

  const updateField = (field: keyof StudentProfile, value: string) => {
    if (readOnly) return;
    setDraft((prev) => ({ ...prev, [field]: value }));
    setSavedNotice(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    try {
      await onSaveProfile(draft);
      setSavedNotice(true);
    } catch {
      setSavedNotice(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Особова картка
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Загальні відомості про учня з ООП
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {draft.grade ? `${draft.grade} клас` : 'Клас не вказано'} · {draft.supportLevel || 'Рівень підтримки не вказано'}
          </p>
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/80 text-sm text-emerald-800 dark:text-emerald-200">
          Відомості про учня збережено.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              ПІБ або псевдонім учня
            </span>
            <input
              type="text"
              required
              disabled={readOnly}
              value={draft.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="Напр. Артем Ш. або Учень №1"
              className={INPUT_CLASS}
            />
            {!readOnly && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Для додаткової конфіденційності можете використовувати скорочені імена або псевдоніми — наприклад, Артем Ш. або Учень №1.
              </p>
            )}
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Дата народження
              </span>
              <input
                type="date"
                disabled={readOnly}
                value={draft.birthDate}
                onChange={(e) => updateField('birthDate', e.target.value)}
                className={`${INPUT_CLASS} px-3 font-mono-num`}
              />
              {!readOnly && (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Необов’язкове поле. За бажанням школи його можна залишати порожнім.
                </p>
              )}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Клас
              </span>
              <input
                type="text"
                required
                disabled={readOnly}
                value={draft.grade}
                onChange={(e) => updateField('grade', e.target.value)}
                placeholder="Напр. 2-Б"
                className={INPUT_CLASS}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Класний керівник
            </span>
            <input
              type="text"
              disabled={readOnly}
              value={draft.classTeacher}
              onChange={(e) => updateField('classTeacher', e.target.value)}
              placeholder="ПІБ класного керівника"
              className={INPUT_CLASS}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Асистент учителя
            </span>
            <input
              type="text"
              disabled={readOnly}
              value={draft.assistantName}
              onChange={(e) => updateField('assistantName', e.target.value)}
              placeholder="ПІБ асистента вчителя"
              className={INPUT_CLASS}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              № висновку ІРЦ
            </span>
            <input
              type="text"
              disabled={readOnly}
              value={draft.ircConclusionNumber}
              onChange={(e) => updateField('ircConclusionNumber', e.target.value)}
              placeholder="Напр. ІРЦ № 248/2025 або код"
              className={INPUT_CLASS}
            />
            {!readOnly && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Необов’язкове поле. За бажанням школи його можна залишати порожнім або вказувати лише код.
              </p>
            )}
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Дата висновку ІРЦ
            </span>
            <input
              type="date"
              disabled={readOnly}
              value={draft.ircConclusionDate}
              onChange={(e) => updateField('ircConclusionDate', e.target.value)}
              className={`${INPUT_CLASS} font-mono-num`}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Категорія труднощів
            </span>
            <input
              type="text"
              list="difficulty-category-presets"
              disabled={readOnly}
              value={draft.difficultyCategory}
              onChange={(e) => updateField('difficultyCategory', e.target.value)}
              placeholder="Оберіть або введіть категорію труднощів"
              className={INPUT_CLASS}
            />
            <datalist id="difficulty-category-presets">
              {DIFFICULTY_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt} />
              ))}
            </datalist>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Рівень підтримки
            </span>
            <select
              disabled={readOnly}
              value={draft.supportLevel}
              onChange={(e) => updateField('supportLevel', e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Оберіть рівень підтримки</option>
              {SUPPORT_LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>
        </div>

        {!readOnly && (
          <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Email батьків (для довідки та доступу)
                </span>
                <input
                  type="email"
                  value={draft.parentEmail || ''}
                  onChange={(e) => updateField('parentEmail', e.target.value)}
                  placeholder="parent@example.ua"
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Firebase UID батьків (прив'язка режиму перегляду)
                </span>
                <input
                  type="text"
                  value={draft.parentUid || ''}
                  onChange={(e) => updateField('parentUid', e.target.value)}
                  placeholder="Опціонально для хмарного входу батьків"
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </label>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              {canDelete && onRequestDelete ? (
                <button
                  type="button"
                  onClick={onRequestDelete}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-200/90 dark:border-rose-900/70 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Видалити учня
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Зберегти відомості
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
