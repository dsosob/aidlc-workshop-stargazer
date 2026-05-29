import { useEffect, useMemo, useRef, useState } from 'react';
import type { ConstellationOut, ObserveResponse } from '../types/api';

interface SkyMapProps {
  data: ObserveResponse | null;
  highlightCode: string | null;
  onSelect: (code: string) => void;
  size?: number;
}

const SIZE_DEFAULT = 600;
const ZOOM_MIN = 1;
const ZOOM_MAX = 6;
const ZOOM_STEP = 1.5;

export function altAzToXY(
  altDeg: number,
  azDeg: number,
  radius: number,
  centerX: number,
  centerY: number,
): { x: number; y: number } {
  const r = ((90 - altDeg) / 90) * radius;
  const azRad = (azDeg * Math.PI) / 180;
  return {
    x: centerX + r * Math.sin(azRad),
    y: centerY - r * Math.cos(azRad),
  };
}

export function magToRadius(mag: number): number {
  if (mag <= 1) return 5;
  if (mag <= 3) return 3;
  return 1.5;
}

/** Pick a subtle warm/cool tint for a star based on spectral hint (mag proxy). */
function starColor(mag: number): string {
  if (mag <= 0.5) return '#fff7ed'; // brightest — warm white
  if (mag <= 2) return '#ffffff';
  if (mag <= 4) return '#e0f2fe'; // slight blue
  return '#cbd5e1'; // dim
}

function computeLabelPosition(c: ConstellationOut): { alt: number; az: number } | null {
  if (c.line_pairs_with_coords.length === 0) return null;
  let altSum = 0;
  let azSum = 0;
  let count = 0;
  for (const lp of c.line_pairs_with_coords) {
    altSum += lp.from.alt + lp.to.alt;
    azSum += lp.from.az + lp.to.az;
    count += 2;
  }
  return { alt: altSum / count, az: azSum / count };
}

export function SkyMap({
  data,
  highlightCode,
  onSelect,
  size = SIZE_DEFAULT,
}: SkyMapProps): JSX.Element {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 8;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startPan: { x: number; y: number };
  } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const labelPositions = useMemo(() => {
    if (!data) return [];
    return data.constellations.map((c) => ({
      code: c.code,
      name_ko: c.name_ko,
      pos: computeLabelPosition(c),
    }));
  }, [data]);

  function toSvgCoord(clientX: number, clientY: number): { x: number; y: number } {
    const svg = svgRef.current;
    if (!svg) return { x: cx, y: cy };
    const rect = svg.getBoundingClientRect();
    const scaleX = size / rect.width;
    const scaleY = size / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function applyZoom(targetZoom: number, anchorX: number, anchorY: number) {
    const newZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetZoom));
    if (newZoom === zoom) return;
    if (newZoom <= 1.0001) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const ratio = newZoom / zoom;
    const newPanX = anchorX - (anchorX - pan.x) * ratio;
    const newPanY = anchorY - (anchorY - pan.y) * ratio;
    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
  }

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    function handle(e: WheelEvent) {
      e.preventDefault();
      const { x, y } = toSvgCoord(e.clientX, e.clientY);
      const factor = e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      applyZoom(zoom * factor, x, y);
    }
    svg.addEventListener('wheel', handle, { passive: false });
    return () => svg.removeEventListener('wheel', handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, pan.x, pan.y]);

  function zoomInCenter() {
    applyZoom(zoom * ZOOM_STEP, cx, cy);
  }
  function zoomOutCenter() {
    applyZoom(zoom / ZOOM_STEP, cx, cy);
  }
  function zoomReset() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function handlePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (zoom <= 1.0001) return;
    const target = e.target as Element;
    if (target.tagName === 'text' || target.tagName === 'line') return;
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPan: { ...pan },
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const ds = dragStateRef.current;
    if (!ds) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = size / rect.width;
    const scaleY = size / rect.height;
    setPan({
      x: ds.startPan.x + dx * scaleX,
      y: ds.startPan.y + dy * scaleY,
    });
  }

  function handlePointerUp(e: React.PointerEvent<SVGSVGElement>) {
    dragStateRef.current = null;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  }

  const transform = `translate(${pan.x} ${pan.y}) scale(${zoom})`;
  const cursor = zoom > 1.0001 ? (isDragging ? 'grabbing' : 'grab') : 'default';

  return (
    <div className="relative">
      {/* Zoom controls */}
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
        {[
          { label: '+', onClick: zoomInCenter, disabled: zoom >= ZOOM_MAX, aria: '확대' },
          { label: '−', onClick: zoomOutCenter, disabled: zoom <= ZOOM_MIN, aria: '축소' },
          {
            label: '⟲',
            onClick: zoomReset,
            disabled: zoom === 1 && pan.x === 0 && pan.y === 0,
            aria: '원래 크기로',
          },
        ].map((btn) => (
          <button
            key={btn.aria}
            type="button"
            onClick={btn.onClick}
            disabled={btn.disabled}
            aria-label={btn.aria}
            className="w-9 h-9 flex items-center justify-center rounded-full text-slate-100 text-base font-semibold border border-white/10 bg-slate-900/60 backdrop-blur-md hover:bg-slate-700/60 hover:border-amber-400/40 disabled:opacity-30 disabled:cursor-not-allowed transition-all focus-visible:ring-2 focus-visible:ring-amber-400/70 shadow-lg"
          >
            {btn.label}
          </button>
        ))}
        {zoom !== 1 && (
          <span className="text-[10px] text-amber-300/80 text-center mt-0.5 font-mono">
            {zoom.toFixed(1)}×
          </span>
        )}
      </div>

      <svg
        ref={svgRef}
        data-testid="sky-map-svg"
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-auto max-w-[600px] mx-auto select-none"
        role="img"
        aria-labelledby="sky-map-title sky-map-desc"
        style={{ cursor }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <title id="sky-map-title">오늘 밤 별자리 맵</title>
        <desc id="sky-map-desc">
          관측 위치/시간/광공해 조건에 따른 별과 별자리를 지평선 돔 형태로 시각화. 마우스 휠로
          커서 위치를 중심으로 확대/축소, 드래그로 이동.
        </desc>

        <defs>
          {/* Dome background — deep space radial gradient */}
          <radialGradient id="dome-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#0a0e27" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#020617" stopOpacity="1" />
          </radialGradient>

          {/* Subtle outer ring glow */}
          <radialGradient id="dome-edge-glow" cx="50%" cy="50%" r="50%">
            <stop offset="85%" stopColor="rgba(99,102,241,0)" />
            <stop offset="98%" stopColor="rgba(99,102,241,0.25)" />
            <stop offset="100%" stopColor="rgba(168,85,247,0.4)" />
          </radialGradient>

          {/* Star glow filter — soft bloom */}
          <filter id="star-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="1.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Bright star bloom — for mag <= 1 */}
          <filter id="star-bloom" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Constellation line glow */}
          <filter id="line-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Highlight (selected constellation) — amber bloom */}
          <filter id="line-glow-highlight" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Aurora gradient for selected constellation lines */}
          <linearGradient id="aurora-line" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#f0abfc" />
          </linearGradient>

          <clipPath id="sky-clip">
            <circle cx={cx} cy={cy} r={radius} />
          </clipPath>
        </defs>

        {/* Outer subtle aurora ring (fixed, not scaled) */}
        <circle cx={cx} cy={cy} r={radius + 4} fill="url(#dome-edge-glow)" />

        {/* Background dome */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="url(#dome-bg)"
          stroke="rgba(148,163,184,0.25)"
          strokeWidth="1"
        />

        {/* Scaled / pannable content */}
        <g transform={transform} clipPath="url(#sky-clip)">
          {/* Altitude guides */}
          <circle
            cx={cx}
            cy={cy}
            r={(radius * 60) / 90}
            fill="none"
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="2 4"
          />
          <circle
            cx={cx}
            cy={cy}
            r={(radius * 30) / 90}
            fill="none"
            stroke="rgba(148,163,184,0.10)"
            strokeDasharray="2 4"
          />

          {data && (
            <>
              {/* Constellation lines (drawn first so stars sit on top) */}
              {data.constellations.flatMap((c) =>
                c.line_pairs_with_coords.map((lp, i) => {
                  const a = altAzToXY(lp.from.alt, lp.from.az, radius, cx, cy);
                  const b = altAzToXY(lp.to.alt, lp.to.az, radius, cx, cy);
                  const isHi = c.code === highlightCode;
                  return (
                    <line
                      key={`${c.code}-${i}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={isHi ? 'url(#aurora-line)' : 'rgba(186,230,253,0.28)'}
                      strokeWidth={isHi ? 2 : 0.9}
                      strokeLinecap="round"
                      filter={isHi ? 'url(#line-glow-highlight)' : 'url(#line-glow)'}
                      data-testid={`sky-map-constellation-${c.code}`}
                      onClick={() => onSelect(c.code)}
                      cursor="pointer"
                    />
                  );
                }),
              )}

              {/* Stars */}
              {data.visible_stars.map((s) => {
                const { x, y } = altAzToXY(s.alt, s.az, radius, cx, cy);
                const r = magToRadius(s.mag);
                const isBright = s.mag <= 1;
                const filterUrl = isBright ? 'url(#star-bloom)' : 'url(#star-glow)';
                return (
                  <circle
                    key={s.hip}
                    cx={x}
                    cy={y}
                    r={r}
                    fill={starColor(s.mag)}
                    filter={filterUrl}
                    className={isBright ? 'star-twinkle' : undefined}
                  >
                    {s.proper && <title>{s.proper}</title>}
                  </circle>
                );
              })}

              {/* Constellation labels */}
              {labelPositions.map(({ code, name_ko, pos }) => {
                if (!pos) return null;
                const { x, y } = altAzToXY(pos.alt, pos.az, radius, cx, cy);
                const isHi = code === highlightCode;
                return (
                  <text
                    key={code}
                    x={x}
                    y={y}
                    fontSize={12}
                    fill={isHi ? '#fde68a' : 'rgba(226,232,240,0.78)'}
                    textAnchor="middle"
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(code)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(code);
                      }
                    }}
                    cursor="pointer"
                    style={{
                      textShadow: isHi
                        ? '0 0 10px rgba(251,191,36,0.7)'
                        : '0 0 6px rgba(15,23,42,0.9)',
                    }}
                  >
                    {name_ko}
                  </text>
                );
              })}
            </>
          )}
        </g>

        {/* Direction markers — fixed */}
        {[
          { x: cx, y: cy - radius - 4, label: 'N' },
          { x: cx + radius + 12, y: cy + 4, label: 'E' },
          { x: cx, y: cy + radius + 16, label: 'S' },
          { x: cx - radius - 12, y: cy + 4, label: 'W' },
        ].map((d) => (
          <text
            key={d.label}
            x={d.x}
            y={d.y}
            textAnchor="middle"
            fontSize={14}
            fill="rgba(186,230,253,0.65)"
            style={{ textShadow: '0 0 8px rgba(99,102,241,0.4)' }}
          >
            {d.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
