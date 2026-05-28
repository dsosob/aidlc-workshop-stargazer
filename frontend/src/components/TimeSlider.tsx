import { useEffect, useState } from 'react';
import { useStore } from '../store';
import type { SunInfo } from '../types/api';
import {
  buildIsoUTC,
  formatMonthDayHHMM,
  isoToTotalMinutes,
  totalMinutesToKst,
} from '../utils/time';

interface TimeSliderProps {
  sun: SunInfo;
}

interface SliderRange {
  sunsetMin: number;
  sunriseMin: number;
  astroEndMin: number | null;
  astroStartMin: number | null;
  /** ISO date (YYYY-MM-DD) of the night-start (sunset) in KST. */
  forNightDate: string;
}

/** Extract YYYY-MM-DD (KST) from an ISO 8601 string with +09:00 offset. */
function kstDateOfIso(iso: string): string {
  // Backend returns sunset like '2026-06-06T19:48:00+09:00'.
  // The KST date is just the prefix before 'T'.
  return iso.slice(0, 10);
}

export function TimeSlider({ sun }: TimeSliderProps): JSX.Element {
  const date = useStore((s) => s.input.date);
  const time = useStore((s) => s.input.time);
  const nightStartDate = useStore((s) => s.input.nightStartDate);
  const setInput = useStore((s) => s.setInput);

  // Cached slider range — only updates when the response describes the
  // current `nightStartDate`, so dragging across midnight does not shift the
  // bounds.
  const [range, setRange] = useState<SliderRange | null>(null);

  useEffect(() => {
    if (sun.sunset === null || sun.sunrise === null) return;
    const sunsetKstDate = kstDateOfIso(sun.sunset);
    if (sunsetKstDate !== nightStartDate) {
      // This response is for a different night (e.g., the user dragged the
      // slider past midnight and the API returned tomorrow's sun info).
      // Keep the previous range stable.
      return;
    }
    setRange({
      sunsetMin: isoToTotalMinutes(sun.sunset),
      sunriseMin: isoToTotalMinutes(sun.sunrise),
      astroEndMin:
        sun.astronomical_twilight_end !== null
          ? isoToTotalMinutes(sun.astronomical_twilight_end)
          : null,
      astroStartMin:
        sun.astronomical_twilight_start !== null
          ? isoToTotalMinutes(sun.astronomical_twilight_start)
          : null,
      forNightDate: nightStartDate,
    });
  }, [sun, nightStartDate]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newMin = Number(e.target.value);
    const { date: newDate, time: newTime } = totalMinutesToKst(newMin);
    // Update only date+time; nightStartDate is anchored by Controls.
    setInput({ date: newDate, time: newTime });
  }

  if (range === null || range.sunriseMin <= range.sunsetMin) {
    return (
      <section className="bg-slate-900 border-b border-slate-800 px-4 py-3 text-slate-400 text-sm">
        {sun.sunset === null
          ? '관측 가능한 시간이 없습니다 (백야/극야).'
          : '시간 슬라이더 준비 중...'}
      </section>
    );
  }

  const currentMin = isoToTotalMinutes(buildIsoUTC(date, time));
  const clampedValue = Math.max(range.sunsetMin, Math.min(range.sunriseMin, currentMin));

  // Build a CSS gradient highlighting the astronomical-night portion.
  const span = range.sunriseMin - range.sunsetMin;
  let gradient: string | undefined;
  if (
    range.astroEndMin !== null &&
    range.astroStartMin !== null &&
    range.astroEndMin < range.astroStartMin
  ) {
    const p1 = ((range.astroEndMin - range.sunsetMin) / span) * 100;
    const p2 = ((range.astroStartMin - range.sunsetMin) / span) * 100;
    gradient = `linear-gradient(to right,
      rgba(148,163,184,0.4) 0%,
      rgba(148,163,184,0.4) ${p1}%,
      rgba(15,23,42,1) ${p1}%,
      rgba(15,23,42,1) ${p2}%,
      rgba(148,163,184,0.4) ${p2}%,
      rgba(148,163,184,0.4) 100%)`;
  }

  return (
    <section className="bg-slate-900 border-b border-slate-800 px-4 py-3 text-slate-200">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-slate-400 whitespace-nowrap">시간 슬라이더</span>
        <input
          data-testid="time-slider"
          type="range"
          min={range.sunsetMin}
          max={range.sunriseMin}
          value={clampedValue}
          onChange={handleChange}
          step={5}
          aria-label="시간 슬라이더"
          className="grow accent-amber-400"
          style={gradient ? { background: gradient } : undefined}
        />
        <span className="font-mono text-amber-400 whitespace-nowrap min-w-[100px] text-right">
          {formatMonthDayHHMM(buildIsoUTC(date, time))}
        </span>
      </div>
    </section>
  );
}
