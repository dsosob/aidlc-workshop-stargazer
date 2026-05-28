import { useEffect } from 'react';
import { useStore } from '../store';

const AUTO_DISMISS_MS = 5000;

export function Toast(): JSX.Element | null {
  const errorMessage = useStore((s) => s.errorMessage);
  const dismiss = useStore((s) => s.dismissError);

  useEffect(() => {
    if (errorMessage === null) return;
    const t = window.setTimeout(dismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(t);
  }, [errorMessage, dismiss]);

  if (errorMessage === null) return null;

  return (
    <div
      data-testid="toast"
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-4 py-2 rounded shadow-lg flex items-center gap-3"
    >
      <span>{errorMessage}</span>
      <button
        type="button"
        data-testid="toast-close-btn"
        onClick={dismiss}
        aria-label="닫기"
        className="text-white hover:text-red-200 focus-visible:ring-2 focus-visible:ring-white rounded px-1"
      >
        ✕
      </button>
    </div>
  );
}
