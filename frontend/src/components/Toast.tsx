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
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)]"
    >
      <div className="glass-panel-strong rounded-2xl px-4 py-3 flex items-start gap-3 border border-rose-400/30 shadow-[0_0_28px_rgba(244,63,94,0.3)]">
        <span aria-hidden="true" className="text-xl mt-0.5">
          ⚠️
        </span>
        <p className="text-sm text-slate-100 leading-relaxed grow">{errorMessage}</p>
        <button
          type="button"
          data-testid="toast-close-btn"
          onClick={dismiss}
          aria-label="닫기"
          className="text-slate-400 hover:text-rose-300 px-1 rounded-full hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-rose-300/60 transition-colors"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
