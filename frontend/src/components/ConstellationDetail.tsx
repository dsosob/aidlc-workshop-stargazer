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
      className="bg-slate-900 rounded-lg p-4 text-slate-200 border border-amber-400/40"
    >
      <header className="flex items-start justify-between mb-2">
        <div>
          <h3 className="text-lg font-semibold">
            {detail?.name_ko ?? '...'}{' '}
            <span className="text-slate-400 text-sm">
              {detail && (
                <>
                  {detail.name_la} · {detail.code}
                </>
              )}
            </span>
          </h3>
          {summary && (
            <p className="text-sm text-slate-400">
              평균 고도 {summary.avg_altitude.toFixed(1)}° · 보이는 별 {summary.visible_star_count}/
              {summary.total_star_count}
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="constellation-detail-close-btn"
          onClick={() => select(null)}
          aria-label="별자리 상세 닫기"
          className="text-slate-400 hover:text-slate-200 px-2 py-1 focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          ✕
        </button>
      </header>

      {loadingDetail && <p className="text-slate-500 text-sm">불러오는 중...</p>}

      {detail && (
        <>
          <p className="text-sm text-slate-300 my-3 leading-relaxed">{detail.myth}</p>

          <details className="text-sm">
            <summary className="cursor-pointer text-slate-400 hover:text-slate-200 select-none">
              소속 별 ({detail.stars.length})
            </summary>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-slate-300">
              {detail.stars.slice(0, 30).map((s) => (
                <li key={s.hip} className="flex justify-between gap-2">
                  <span className="truncate">{s.proper ?? s.bayer ?? `HIP ${s.hip}`}</span>
                  <span className="text-slate-500 font-mono">{s.mag.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
