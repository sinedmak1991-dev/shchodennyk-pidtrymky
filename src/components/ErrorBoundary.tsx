import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Сталася неочікувана помилка під час роботи додатку.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error && parsed.operationType) {
          displayMessage = `Помилка доступу до бази даних (${parsed.operationType} · ${parsed.path || 'Firestore'}): ${parsed.error}`;
        }
      } catch {
        // plain error message
      }

      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Виникла помилка під час обробки даних
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 break-words">
              {displayMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 text-sm font-medium rounded-xl bg-accent hover:bg-accent-hover text-white transition-colors cursor-pointer"
            >
              Перезавантажити сторінку
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
