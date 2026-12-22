import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DYNAMICS_SPHERES } from '../../data/constants';
import type { DynamicsData, DynamicsSphereRow } from '../../types/journal';

interface Props {
  studentName: string;
  dynamics: DynamicsData;
  readOnly: boolean;
  onSaveSemester: (semester: 1 | 2, spheres: Record<string, DynamicsSphereRow>) => Promise<void> | void;
}

export const DynamicsSection: React.FC<Props> = ({
  studentName,
  dynamics,
  readOnly,
  onSaveSemester,
}) => {
  const [semester, setSemester] = useState<1 | 2>(1);
  const [draft, setDraft] = useState<Record<string, DynamicsSphereRow>>(dynamics[1]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(dynamics[semester] || {});
    setSavedMsg(null);
  }, [dynamics, semester]);

  const updateSphere = (sphereKey: string, field: keyof DynamicsSphereRow, value: string) => {
    if (readOnly) return;
    setDraft((prev) => ({
      ...prev,
      [sphereKey]: {
        ...(prev[sphereKey] || {
          sphereKey,
          goal: '',
          expectedResults: '',
          achievedLevel: '',
        }),
        [field]: value,
      },
    }));
    setSavedMsg(null);
  };

  const handleSave = async () => {
    if (readOnly) return;
    try {
      await onSaveSemester(semester, draft);
      setSavedMsg(`Аналіз динаміки за ${semester === 1 ? 'І' : 'ІІ'} семестр збережено`);
    } catch {
      setSavedMsg(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {studentName}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Аналіз динаміки розвитку дитини з ООП
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-surface-subtle border border-slate-200/70 dark:border-slate-800 rounded-xl">
            {([1, 2] as const).map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSemester(sem)}
                className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  semester === sem
                    ? 'bg-surface text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sem === 1 ? 'І семестр' : 'ІІ семестр'}
              </button>
            ))}
          </div>

          {!readOnly && (
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Зберегти
            </button>
          )}
        </div>
      </div>

      {savedMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200">
          {savedMsg}
        </div>
      )}

      {/* 6 Fixed Spheres */}
      <div className="space-y-4">
        {DYNAMICS_SPHERES.map((sphere) => {
          const row = draft[sphere.key] || {
            sphereKey: sphere.key,
            goal: '',
            expectedResults: '',
            achievedLevel: '',
          };
          return (
            <div
              key={sphere.key}
              className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none"
            >
              <div className="flex items-baseline gap-2.5 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
                <span className="font-mono-num text-sm font-semibold text-slate-400 dark:text-slate-500">
                  0{sphere.number}
                </span>
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {sphere.title}
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Ціль
                  </span>
                  <textarea
                    rows={3}
                    disabled={readOnly}
                    value={row.goal}
                    onChange={(e) => updateSphere(sphere.key, 'goal', e.target.value)}
                    placeholder="Визначена ціль відповідно до ІПР..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-85"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Очікувані результати
                  </span>
                  <textarea
                    rows={3}
                    disabled={readOnly}
                    value={row.expectedResults}
                    onChange={(e) => updateSphere(sphere.key, 'expectedResults', e.target.value)}
                    placeholder="Конкретні очікувані вміння на кінець семестру..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-85"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Рівень досягнутих результатів
                  </span>
                  <textarea
                    rows={3}
                    disabled={readOnly}
                    value={row.achievedLevel}
                    onChange={(e) => updateSphere(sphere.key, 'achievedLevel', e.target.value)}
                    placeholder="Фактичний прогрес та рівень досягнення..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-85"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
