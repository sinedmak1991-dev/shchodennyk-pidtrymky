import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<Props> = ({ onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
    >
      <div
        className="w-full max-w-lg max-h-[85vh] flex flex-col bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="privacy-policy-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Політика конфіденційності
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Щоденник підтримки · Умови обробки персональних даних
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto space-y-4 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
          <section className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              1. Які дані зберігаються
            </h3>
            <p>
              Для роботи облікового запису в системі зберігаються електронна пошта (email), ПІБ
              користувача, відомості про заклад освіти, а також робочі записи Щоденника підтримки
              (розклад, облік відвідуваності, спостереження, динаміка розвитку та взаємодія з
              батьками).
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              2. Мета обробки даних
            </h3>
            <p>
              Дані використовуються виключно для ведення електронного Щоденника підтримки в межах
              організації інклюзивного навчання та обміну інформацією між асистентом учителя,
              батьками й адміністрацією закладу освіти.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              3. Мінімізація даних учнів і псевдоніми
            </h3>
            <p>
              Система не вимагає обов’язкового збереження повних ПІБ учнів, дат народження чи
              номерів висновків ІРЦ. За рішенням закладу освіти можна використовувати скорочені
              імена або псевдоніми (наприклад, «Артем Ш.» чи «Учень №1»), а відповідність реальним
              спискам зберігати локально в закладі.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              4. Захист і непередача третім особам
            </h3>
            <p>
              Персональні дані не передаються третім особам і не використовуються в рекламних чи
              комерційних цілях. Доступ у системі розмежований за ролями: батьки переглядають лише
              відкриті розділи щодо своєї дитини, а службові нотатки асистента залишаються
              приватними.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              5. Зміна або видалення облікового запису
            </h3>
            <p>
              Облікові записи створюються та адмініструються закладом освіти. Для оновлення даних,
              відкликання згоди або видалення облікового запису зверніться до адміністратора вашого
              закладу освіти або на пошту відповідального адміністратора:{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">
                sinedmak1991@gmail.com
              </span>
              .
            </p>
          </section>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
};
