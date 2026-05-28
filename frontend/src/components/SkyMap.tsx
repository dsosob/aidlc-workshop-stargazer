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
  const dragStateRef = useRef<{ startX: number; startY: number; startPan: { x: number; y: number } } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const labelPositions = useMemo(() => {
    if (!data) return [];
    return data.constellations.map((c) => ({
      code: c.code,
      name_ko: c.name_ko,
      pos: computeLabelPosition(c),
    }));
  }, [data]);

  /** Convert client (mouse) coordinates to SVG viewBox coordinates. */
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

  /** Apply a zoom transform anchored at (anchorX, anchorY) in SVG coords. */
  function applyZoom(targetZoom: number, anchorX: number, anchorY: number) {
    const newZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetZoom));
    if (newZoom === zoom) return;
    if (newZoom <= 1.0001) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    // World point at the anchor before the zoom: (anchorX - pan.x) / zoom.
    // After: anchorX = world * newZoom + newPan.x  =>  newPan = anchor - world*newZoom.
    const ratio = newZoom / zoom;
    const newPanX = anchorX - (anchorX - pan.x) * ratio;
    const newPanY = anchorY - (anchorY - pan.y) * ratio;
    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
  }

  // Wheel zoom — must be a non-passive listener so we can preventDefault.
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

  /* Pan via drag (only when zoomed in) */
  function handlePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (zoom <= 1.0001) return;
    // Don't start a pan when clicking on a constellation label/line.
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
    // Scale client deltas to SVG viewBox coords.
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
      {/* Zoom controls (HTML, outside SVG) */}
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
        <button
          type="button"
          onClick={zoomInCenter}
          aria-label="확대"
          disabled={zoom >= ZOOM_MAX}
          className="w-9 h-9 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 rounded font-bold text-lg focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          +
        </button>
        <button
          type="button"
          onClick={zoomOutCenter}
          aria-label="축소"
          disabled={zoom <= ZOOM_MIN}
          className="w-9 h-9 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 rounded font-bold text-lg focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          −
        </button>
        <button
          type="button"
          onClick={zoomReset}
          aria-label="원래 크기로"
          disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
          className="w-9 h-9 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 rounded text-xs focus-visible:ring-2 focus-visible:ring-amber-400"
          title="원래 크기"
        >
          ⟲
        </button>
        {zoom !== 1 && (
          <span className="text-xs text-slate-400 text-center mt-1">{zoom.toFixed(1)}×</span>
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
          관측 위치/시간/광공해 조건에 따른 별과 별자리를 지평선 돔 형태로 시각화. 마우스 휠로 커서 위치를 중심으로 확대/축소, 드래그로 이동.
        </desc>

        {/* Clip everything to the dome. */}
        <defs>
          <clipPath id="sky-clip">
            <circle cx={cx} cy={cy} r={radius} />
          </clipPath>
        </defs>

        <circle cx={cx} cy={cy} r={radius} fill="#0f172a" stroke="rgba(255,255,255,0.2)" />

        {/* Scaled, pannable content */}
        <g transform={transform} clipPath="url(#sky-clip)">
          {/* Altitude guides */}
          <circle cx={cx} cy={cy} r={(radius * 60) / 90} fill="none" stroke="rgba(255,255,255,0.08)" />
          <circle cx={cx} cy={cy} r={(radius * 30) / 90} fill="none" stroke="rgba(255,255,255,0.08)" />

          {data && (
            <>
              {/* Stars */}
              {data.visible_stars.map((s) => {
                const { x, y } = altAzToXY(s.alt, s.az, radius, cx, cy);
                return (
                  <circle key={s.hip} cx={x} cy={y} r={magToRadius(s.mag)} fill="#ffffff">
                    {s.proper && <title>{s.proper}</title>}
                  </circle>
                );
              })}

              {/* Constellation lines */}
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
                      stroke={isHi ? '#fbbf24' : 'rgba(255,255,255,0.3)'}
                      strokeWidth={isHi ? 2 : 1}
                      data-testid={`sky-map-constellation-${c.code}`}
                      onClick={() => onSelect(c.code)}
                      cursor="pointer"
                    />
                  );
                }),
              )}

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
                    fill={isHi ? '#fbbf24' : 'rgba(255,255,255,0.7)'}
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
                  >
                    {name_ko}
                  </text>
                );
              })}
            </>
          )}
        </g>

        {/* Direction markers — never scaled */}
        <text x={cx} y={cy - radius - 4} textAnchor="middle" className="fill-slate-400" fontSize={14}>
          N
        </text>
        <text x={cx + radius + 12} y={cy + 4} textAnchor="middle" className="fill-slate-400" fontSize={14}>
          E
        </text>
        <text x={cx} y={cy + radius + 16} textAnchor="middle" className="fill-slate-400" fontSize={14}>
          S
        </text>
        <text x={cx - radius - 12} y={cy + 4} textAnchor="middle" className="fill-slate-400" fontSize={14}>
          W
        </text>
      </svg>
    </div>
  );
}
