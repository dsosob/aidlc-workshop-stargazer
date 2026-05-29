import { useEffect, useState } from 'react';
import { apiClient, mapErrorToMessage } from '../api/client';
import { useStore } from '../store';
import type { ConstellationDetailType } from '../types/api';

export function ConstellationDetail(): JSX.Element | null {
  const selectedCode = useStore((s) => s.selectedCode);
  const select = useStore((s) => s.selectConstellation);
  const setError = useStore((s) => s.setError);
  const constellations = useStore((s) => s.lastResponse?.constellations);

  const [detail, setDetail] = useState<ConstellationDetailType | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (selectedCode === null) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    apiClient
      .getConstellation(selectedCode)
      .then((d) => {
        if (cancelled) return;
        setDetail(d);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(mapErrorToMessage(err));
        setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCode, setError]);

  if (selectedCode === null) return null;

  const summary = constellations?.find((c) => c.code === selectedCode);

  return (
    <section
      data-testid="constellation-detail-card"
      className="glass-panel-strong rounded-2xl p-4 relative overflow-hidden"
    >
      <span
        aria-hidden="true"
        className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br from-amber-300/20 via-fuchsia-400/15 to-transparent blur-2xl pointer-events-none"
      />
      <header className="flex items-start justify-between gap-3 mb-2 relative">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold flex items-baseline gap-2 flex-wrap">
            <span className="aurora-text">{detail?.name_ko ?? '...'}</span>
            {detail && (
              <span className="text-slate-400 text-xs font-normal">
                {detail.name_la} · {detail.code}
              </span>
            )}
          </h3>
          {summary && (
            <p className="text-xs text-slate-400 mt-0.5">
              평균 고도{' '}
              <span className="text-slate-200 font-mono">{summary.avg_altitude.toFixed(1)}°</span>{' '}
              · 보이는 별{' '}
              <span className="text-slate-200 font-mono">
                {summary.visible_star_count}/{summary.total_star_count}
              </span>
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="constellation-detail-close-btn"
          onClick={() => select(null)}
          aria-label="별자리 상세 닫기"
          className="text-slate-400 hover:text-amber-300 px-2 py-1 rounded-full hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-amber-300/60 transition-colors"
        >
          ✕
        </button>
      </header>

      {loadingDetail && <p className="text-slate-500 text-sm relative">불러오는 중...</p>}

      {detail && (
        <div className="relative">
          <p className="text-sm text-slate-300 my-3 leading-relaxed">{detail.myth}</p>

          <details className="text-sm group">
            <summary className="cursor-pointer text-slate-400 hover:text-amber-300 select-none flex items-center gap-1 transition-colors">
              <span className="transition-transform group-open:rotate-90">▸</span>
              <span>소속 별 ({detail.stars.length})</span>
            </summary>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-slate-300">
              {detail.stars.slice(0, 30).map((s) => (
                <li key={s.hip} className="flex justify-between gap-2">
                  <span className="truncate">
                    {s.proper ?? s.bayer ?? `HIP ${s.hip}`}
                  </span>
                  <span className="text-slate-500 font-mono">{s.mag.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}
