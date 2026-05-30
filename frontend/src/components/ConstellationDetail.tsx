import { useEffect, useMemo, useState } from 'react';
import { apiClient, mapErrorToMessage } from '../api/client';
import { useStore } from '../store';
import type { ConstellationDetailType, ConstellationOut } from '../types/api';

/**
 * Tangent-plane projection from the constellation centroid.
 *
 * For the small angular region covered by a single constellation, this is a
 * sufficient approximation for visualisation:
 *
 *   x = Δaz · cos(centroid_alt)   (east-positive)
 *   y = Δalt                      (up-positive)
 *
 * Δaz is wrapped to [-180, 180] so constellations crossing the 0°/360°
 * azimuth seam render correctly.
 */
function projectToLocalPlane(
  altDeg: number,
  azDeg: number,
  centroidAltDeg: number,
  centroidAzDeg: number,
): { x: number; y: number } {
  const dAz = ((azDeg - centroidAzDeg + 540) % 360) - 180;
  const cosAlt = Math.cos((centroidAltDeg * Math.PI) / 180);
  return {
    x: dAz * cosAlt,
    y: altDeg - centroidAltDeg,
  };
}

interface MiniProps {
  constellation: ConstellationOut;
  /** hip → mag for stars currently above the Bortle limit (renders bright). */
  visibleMag: Map<number, number>;
  /** hip → display name (proper / bayer) for label hover. */
  starNames: Map<number, string | undefined>;
}

const MINI_SIZE = 280;

function MiniConstellationMap({ constellation, visibleMag, starNames }: MiniProps): JSX.Element {
  // 1. Collect unique star positions from line endpoints.
  const points = useMemo(() => {
    const m = new Map<number, { alt: number; az: number }>();
    for (const lp of constellation.line_pairs_with_coords) {
      m.set(lp.from.hip, { alt: lp.from.alt, az: lp.from.az });
      m.set(lp.to.hip, { alt: lp.to.alt, az: lp.to.az });
    }
    return m;
  }, [constellation]);

  // 2. Vector centroid (handles azimuth wrap-around).
  const centroid = useMemo(() => {
    if (points.size === 0) return { alt: 0, az: 0 };
    let altSum = 0;
    let xSum = 0;
    let ySum = 0;
    for (const p of points.values()) {
      altSum += p.alt;
      xSum += Math.cos((p.az * Math.PI) / 180);
      ySum += Math.sin((p.az * Math.PI) / 180);
    }
    return {
      alt: altSum / points.size,
      az: ((Math.atan2(ySum, xSum) * 180) / Math.PI + 360) % 360,
    };
  }, [points]);

  // 3. Project to local plane and compute bounding box.
  const projection = useMemo(() => {
    const proj = new Map<number, { x: number; y: number }>();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [hip, p] of points) {
      const xy = projectToLocalPlane(p.alt, p.az, centroid.alt, centroid.az);
      proj.set(hip, xy);
      if (xy.x < minX) minX = xy.x;
      if (xy.x > maxX) maxX = xy.x;
      if (xy.y < minY) minY = xy.y;
      if (xy.y > maxY) maxY = xy.y;
    }
    const w = Math.max(maxX - minX, 1);
    const h = Math.max(maxY - minY, 1);
    const span = Math.max(w, h);
    const padding = span * 0.15 + 0.5;
    minX -= padding;
    maxX += padding;
    minY -= padding;
    maxY += padding;
    const paddedSpan = Math.max(maxX - minX, maxY - minY);
    const scale = MINI_SIZE / paddedSpan;
    const offsetX = (MINI_SIZE - (maxX - minX) * scale) / 2;
    const offsetY = (MINI_SIZE - (maxY - minY) * scale) / 2;
    return { proj, minX, minY, scale, offsetX, offsetY };
  }, [points, centroid]);

  function toSvg(p: { x: number; y: number }): { sx: number; sy: number } {
    const sx = (p.x - projection.minX) * projection.scale + projection.offsetX;
    // y inverted (SVG y grows downward, but we want larger alt → up)
    const sy = MINI_SIZE - ((p.y - projection.minY) * projection.scale + projection.offsetY);
    return { sx, sy };
  }

  if (points.size < 2) {
    return (
      <div className="w-full md:w-[280px] h-[200px] flex items-center justify-center text-slate-400 text-sm rounded-xl bg-slate-900/40 border border-white/5">
        이 시간에 보이는 별이 부족합니다
      </div>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${MINI_SIZE} ${MINI_SIZE}`}
      className="w-full h-auto max-w-[280px] mx-auto rounded-xl bg-gradient-to-br from-slate-950/60 via-indigo-950/40 to-slate-950/60 border border-white/10"
      role="img"
      aria-label={`${constellation.name_ko} 별자리 확대 보기`}
    >
      <defs>
        <filter id="mini-star-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.2" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="mini-star-bloom" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="2.4" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="mini-line-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="mini-aurora-line" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f0abfc" />
        </linearGradient>
      </defs>

      {/* Constellation lines */}
      {constellation.line_pairs_with_coords.map((lp, i) => {
        const a = projection.proj.get(lp.from.hip);
        const b = projection.proj.get(lp.to.hip);
        if (!a || !b) return null;
        const sa = toSvg(a);
        const sb = toSvg(b);
        return (
          <line
            key={i}
            x1={sa.sx}
            y1={sa.sy}
            x2={sb.sx}
            y2={sb.sy}
            stroke="url(#mini-aurora-line)"
            strokeWidth={1.4}
            strokeOpacity={0.7}
            strokeLinecap="round"
            filter="url(#mini-line-glow)"
          />
        );
      })}

      {/* Stars */}
      {Array.from(points.keys()).map((hip) => {
        const proj = projection.proj.get(hip)!;
        const { sx, sy } = toSvg(proj);
        const mag = visibleMag.get(hip);
        const isVisibleStar = mag !== undefined;
        const r = !isVisibleStar ? 1.3 : mag <= 1 ? 5 : mag <= 3 ? 3.5 : 2.2;
        const fill = !isVisibleStar
          ? 'rgba(186,230,253,0.45)'
          : mag <= 0.5
            ? '#fff7ed'
            : mag <= 2
              ? '#ffffff'
              : '#e0f2fe';
        const filter = isVisibleStar && mag <= 1 ? 'url(#mini-star-bloom)' : 'url(#mini-star-glow)';
        const name = starNames.get(hip);
        return (
          <circle
            key={hip}
            cx={sx}
            cy={sy}
            r={r}
            fill={fill}
            filter={filter}
            className={isVisibleStar && mag <= 1 ? 'star-twinkle' : undefined}
          >
            {name && <title>{name}</title>}
          </circle>
        );
      })}

      {/* Bright-star labels (proper name, mag <= 3, only for visible stars) */}
      {Array.from(points.keys())
        .filter((hip) => {
          const mag = visibleMag.get(hip);
          return mag !== undefined && mag <= 3 && starNames.get(hip);
        })
        .map((hip) => {
          const proj = projection.proj.get(hip)!;
          const { sx, sy } = toSvg(proj);
          return (
            <text
              key={`label-${hip}`}
              x={sx + 6}
              y={sy - 5}
              fontSize={9}
              fill="rgba(253,230,138,0.8)"
              style={{ textShadow: '0 0 4px rgba(15,23,42,0.9)' }}
              pointerEvents="none"
            >
              {starNames.get(hip)}
            </text>
          );
        })}
    </svg>
  );
}

export function ConstellationDetail(): JSX.Element | null {
  const selectedCode = useStore((s) => s.selectedCode);
  const select = useStore((s) => s.selectConstellation);
  const setError = useStore((s) => s.setError);
  const lastResponse = useStore((s) => s.lastResponse);

  const [detail, setDetail] = useState<ConstellationDetailType | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showAllStars, setShowAllStars] = useState(false);

  useEffect(() => {
    if (selectedCode === null) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    setShowAllStars(false); // reset expansion when constellation changes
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

  // Keyboard escape to close.
  useEffect(() => {
    if (selectedCode === null) return;
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') select(null);
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [selectedCode, select]);

  if (selectedCode === null) return null;

  const summary = lastResponse?.constellations.find((c) => c.code === selectedCode);

  // Build mag map (visible-stars only) and proper-name map (detail + visible-stars).
  const visibleMag = new Map<number, number>();
  const starNames = new Map<number, string | undefined>();
  if (lastResponse) {
    for (const s of lastResponse.visible_stars) {
      visibleMag.set(s.hip, s.mag);
      if (s.proper) starNames.set(s.hip, s.proper);
    }
  }
  if (detail) {
    for (const s of detail.stars) {
      const existing = starNames.get(s.hip);
      if (!existing) starNames.set(s.hip, s.proper ?? s.bayer ?? undefined);
    }
  }

  return (
    <section
      data-testid="constellation-detail-card"
      className="glass-panel-strong border-t border-white/10 p-4 md:p-6 m-4 md:mx-6 md:mb-6 rounded-2xl relative overflow-hidden slide-up"
      role="region"
      aria-label="별자리 상세"
    >
      {/* Aurora corner accents */}
      <span
        aria-hidden="true"
        className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-gradient-to-br from-amber-300/20 via-fuchsia-400/15 to-transparent blur-3xl pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-gradient-to-tr from-cyan-400/15 via-indigo-400/10 to-transparent blur-3xl pointer-events-none"
      />

      <div className="grid gap-5 md:grid-cols-[280px_1fr] relative">
        {/* Left: zoomed mini-map */}
        <div className="flex flex-col items-center">
          {summary ? (
            <MiniConstellationMap
              constellation={summary}
              visibleMag={visibleMag}
              starNames={starNames}
            />
          ) : (
            <div className="w-full md:w-[280px] h-[200px] flex items-center justify-center text-slate-400 text-sm rounded-xl bg-slate-900/40 border border-white/5">
              이 시간에 관측 불가
            </div>
          )}
          {summary && (
            <p className="text-[11px] text-slate-400 mt-2 text-center">
              {summary.line_pairs_with_coords.length}개 선 · 보이는 별{' '}
              <span className="text-amber-300 font-mono">{summary.visible_star_count}</span>/
              <span className="font-mono">{summary.total_star_count}</span>
            </p>
          )}
        </div>

        {/* Right: description + stars */}
        <div className="min-w-0 flex flex-col">
          <header className="flex items-start justify-between gap-3 mb-2">
            <div className="min-w-0">
              <h3 className="text-2xl font-semibold flex items-baseline gap-2 flex-wrap">
                <span className="aurora-text">{detail?.name_ko ?? '...'}</span>
                {detail && (
                  <span className="text-slate-400 text-sm font-normal">
                    {detail.name_la} · {detail.code}
                  </span>
                )}
              </h3>
              {summary && (
                <p className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>
                    평균 고도{' '}
                    <span className="text-slate-200 font-mono">
                      {summary.avg_altitude.toFixed(1)}°
                    </span>
                  </span>
                  <span>
                    추천 점수{' '}
                    <span className="text-amber-300 font-mono">{summary.score.toFixed(1)}</span>
                  </span>
                </p>
              )}
            </div>
            <button
              type="button"
              data-testid="constellation-detail-close-btn"
              onClick={() => select(null)}
              aria-label="별자리 상세 닫기"
              className="text-slate-400 hover:text-amber-300 px-2 py-1 rounded-full hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-amber-300/60 transition-colors shrink-0"
            >
              ✕
            </button>
          </header>

          {loadingDetail && <p className="text-slate-500 text-sm">불러오는 중...</p>}

          {detail && (
            <>
              <p className="text-sm text-slate-300 my-3 leading-relaxed">{detail.myth}</p>

              {(() => {
                const COLLAPSED_LIMIT = 24;
                const totalStars = detail.stars.length;
                const visibleStars = showAllStars
                  ? detail.stars
                  : detail.stars.slice(0, COLLAPSED_LIMIT);
                const hasMore = totalStars > COLLAPSED_LIMIT;
                return (
                  <details className="text-sm group mt-1" open>
                    <summary className="cursor-pointer text-slate-400 hover:text-amber-300 select-none flex items-center gap-1 transition-colors w-fit">
                      <span className="transition-transform group-open:rotate-90">▸</span>
                      <span>소속 별 ({totalStars})</span>
                    </summary>
                    <ul
                      className={`mt-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1 text-slate-300 text-sm ${
                        showAllStars ? 'max-h-72 overflow-y-auto pr-2 custom-scrollbar' : ''
                      }`}
                    >
                      {visibleStars.map((s) => (
                        <li key={s.hip} className="flex justify-between gap-2">
                          <span className="truncate">
                            {s.proper ?? s.bayer ?? `HIP ${s.hip}`}
                          </span>
                          <span className="text-slate-500 font-mono shrink-0">
                            {s.mag.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {hasMore && (
                      <button
                        type="button"
                        onClick={() => setShowAllStars(!showAllStars)}
                        className="mt-2 text-xs text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-amber-300/60 rounded px-1 py-0.5 transition-colors"
                      >
                        {showAllStars
                          ? '접기'
                          : `… 외 ${totalStars - COLLAPSED_LIMIT}개 더 보기`}
                      </button>
                    )}
                  </details>
                );
              })()}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
