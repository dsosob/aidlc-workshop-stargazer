import type { MoonInfo, SunInfo } from '../types/api';
import { formatHHMM } from '../utils/time';

interface InfoPanelProps {
  sun: SunInfo;
  moon: MoonInfo;
}

export function InfoPanel({ sun, moon }: InfoPanelProps): JSX.Element {
  const illumPct = Math.round(moon.illumination * 100);

  return (
    <section className="glass-panel rounded-2xl p-4">
      <h2 className="text-base font-semibold mb-3 flex items-center gap-2 aurora-text">
        <span aria-hidden="true">🌙</span>
        오늘 밤 관측 정보
      </h2>
      <dl className="space-y-1.5 text-sm">
        <Row label="일몰" value={formatHHMM(sun.sunset)} testid="info-panel-sunset" />
        <Row label="시민 박명 종료" value={formatHHMM(sun.civil_twilight_end)} />
        <Row
          label="천문 박명 종료"
          subLabel="(관측 시작)"
          value={formatHHMM(sun.astronomical_twilight_end)}
          highlight
          testid="info-panel-astro-end"
        />
        <Row
          label="천문 박명 시작"
          subLabel="(관측 종료)"
          value={formatHHMM(sun.astronomical_twilight_start)}
          highlight
        />
        <Row label="일출" value={formatHHMM(sun.sunrise)} />
        <div className="pt-2 mt-1 border-t border-white/10">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-slate-400 text-xs">달</dt>
            <dd
              data-testid="info-panel-moon"
              className="text-right flex items-baseline gap-2 font-medium"
            >
              <span aria-hidden="true" className="text-2xl breathe-amber">
                {moon.emoji}
              </span>
              <span className="text-slate-100">{moon.phase_name}</span>
              <span className="text-slate-400 font-mono text-xs">{illumPct}%</span>
            </dd>
          </div>
        </div>
      </dl>
    </section>
  );
}

interface RowProps {
  label: string;
  subLabel?: string;
  value: string;
  highlight?: boolean;
  testid?: string;
}

function Row({ label, subLabel, value, highlight, testid }: RowProps): JSX.Element {
  return (
    <div className="flex justify-between items-baseline gap-2">
      <dt className="text-slate-400 text-xs flex items-baseline gap-1">
        <span>{label}</span>
        {subLabel && <span className="text-slate-500/80 text-[10px]">{subLabel}</span>}
      </dt>
      <dd
        data-testid={testid}
        className={`font-mono ${highlight ? 'text-amber-300' : 'text-slate-100'}`}
      >
        {value}
      </dd>
    </div>
  );
}
