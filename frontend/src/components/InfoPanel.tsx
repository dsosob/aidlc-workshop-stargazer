import type { MoonInfo, SunInfo } from '../types/api';
import { formatHHMM } from '../utils/time';

interface InfoPanelProps {
  sun: SunInfo;
  moon: MoonInfo;
}

export function InfoPanel({ sun, moon }: InfoPanelProps): JSX.Element {
  const illumPct = Math.round(moon.illumination * 100);

  return (
    <section className="bg-slate-900 rounded-lg p-4 text-slate-200 border border-slate-800">
      <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
        <span aria-hidden="true">🌙</span>
        오늘 밤 관측 정보
      </h2>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-400">일몰</dt>
          <dd data-testid="info-panel-sunset">{formatHHMM(sun.sunset)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-400">시민 박명 종료</dt>
          <dd>{formatHHMM(sun.civil_twilight_end)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-400">천문 박명 종료 (관측 시작)</dt>
          <dd data-testid="info-panel-astro-end" className="text-amber-400">
            {formatHHMM(sun.astronomical_twilight_end)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-400">천문 박명 시작 (관측 종료)</dt>
          <dd className="text-amber-400">{formatHHMM(sun.astronomical_twilight_start)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-400">일출</dt>
          <dd>{formatHHMM(sun.sunrise)}</dd>
        </div>
        <div className="flex justify-between pt-2 border-t border-slate-800">
          <dt className="text-slate-400">달</dt>
          <dd data-testid="info-panel-moon">
            <span aria-hidden="true">{moon.emoji}</span> {moon.phase_name}{' '}
            <span className="text-slate-400">{illumPct}%</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
