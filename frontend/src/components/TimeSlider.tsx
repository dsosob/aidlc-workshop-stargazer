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
  forNightDate: string;
}

function kstDateOfIso(iso: string): string {
  return iso.slice(0, 10);
}

export function TimeSlider({ sun }: TimeSliderProps): JSX.Element {
  const date = useStore((s) => s.input.date);
  const time = useStore((s) => s.input.time);
  const nightStartDate = useStore((s) => s.input.nightStartDate);
  const setInput = useStore((s) => s.setInput);

  const [range, setRange] = useState<SliderRange | null>(null);

  useEffect(() => {
    if (sun.sunset === null || sun.sunrise === null) return;
    const sunsetKstDate = kstDateOfIso(sun.sunset);
    if (sunsetKstDate !== nightStartDate) return;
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
    setInput({ date: newDate, time: newTime });
  }

  if (range === null || range.sunriseMin <= range.sunsetMin) {
    return (
      <section className="px-4 md:px-6 py-3 backdrop-blur-md bg-slate-950/30 border-b border-white/5 text-slate-400 text-sm">
        {sun.sunset === null
          ? '관측 가능한 시간이 없습니다 (백야/극야).'
          : '시간 슬라이더 준비 중...'}
      </section>
    );
  }

  const currentMin = isoToTotalMinutes(buildIsoUTC(date, time));
  const clampedValue = Math.max(range.sunsetMin, Math.min(range.sunriseMin, currentMin));

  // Track gradient — soft twilight → deep night → twilight transitions.
  const span = range.sunriseMin - range.sunsetMin;
  let trackBg: string | undefined;
  if (
    range.astroEndMin !== null &&
    range.astroStartMin !== null &&
    range.astroEndMin < range.astroStartMin
  ) {
    const p1 = ((range.astroEndMin - range.sunsetMin) / span) * 100;
    const p2 = ((range.astroStartMin - range.sunsetMin) / span) * 100;
    trackBg = `linear-gradient(to right,
      rgba(251,191,36,0.45) 0%,
      rgba(251,146,60,0.4) ${Math.max(0, p1 - 5)}%,
      rgba(99,102,241,0.55) ${p1}%,
      rgba(15,23,42,0.95) ${(p1 + p2) / 2}%,
      rgba(99,102,241,0.55) ${p2}%,
      rgba(244,114,182,0.4) ${Math.min(100, p2 + 5)}%,
      rgba(251,191,36,0.45) 100%)`;
  }

  return (
    <section className="px-4 md:px-6 py-3 backdrop-blur-md bg-slate-950/30 border-b border-white/5">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-slate-400 text-xs whitespace-nowrap">시간 슬라이더</span>
        <input
          data-testid="time-slider"
          type="range"
          min={range.sunsetMin}
          max={range.sunriseMin}
          value={clampedValue}
          onChange={handleChange}
          step={5}
          aria-label="시간 슬라이더"
          className="grow accent-amber-300 h-2 rounded-full appearance-none cursor-pointer"
          style={trackBg ? { background: trackBg } : undefined}
        />
        <span className="font-mono aurora-text font-semibold whitespace-nowrap min-w-[110px] text-right">
          {formatMonthDayHHMM(buildIsoUTC(date, time))}
        </span>
      </div>
    </section>
  );
}
