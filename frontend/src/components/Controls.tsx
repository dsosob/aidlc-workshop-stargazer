import { useStore } from '../store';
import type { Location } from '../types/api';

const BORTLE_DESCRIPTION: Record<number, string> = {
  1: '최상의 어둠',
  2: '전형적 어두운 곳',
  3: '시골 하늘',
  4: '시골/교외 경계',
  5: '교외 하늘',
  6: '밝은 교외',
  7: '교외/도시 경계',
  8: '도시 하늘',
  9: '도심',
};

export function Controls(): JSX.Element {
  const locations = useStore((s) => s.locations);
  const input = useStore((s) => s.input);
  const setInput = useStore((s) => s.setInput);
  const setLocation = useStore((s) => s.setLocation);
  const limitingMag = useStore((s) => s.lastResponse?.limiting_magnitude);

  function handleCity(e: React.ChangeEvent<HTMLSelectElement>) {
    const key = e.target.value;
    if (key === '') {
      setInput({ locationKey: null, locationName: '직접 입력' });
      return;
    }
    const loc: Location | undefined = locations.find((l) => l.key === key);
    if (loc) setLocation(loc);
  }

  return (
    <section className="bg-slate-900 border-b border-slate-800 px-4 py-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-xs text-slate-400">
          위치
          <select
            data-testid="controls-city-select"
            className="mt-1 bg-slate-800 text-slate-100 px-2 py-1 rounded border border-slate-700 focus-visible:ring-2 focus-visible:ring-amber-400"
            value={input.locationKey ?? ''}
            onChange={handleCity}
          >
            <option value="">직접 입력</option>
            {locations.map((l) => (
              <option key={l.key} value={l.key}>
                {l.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          위도
          <input
            data-testid="controls-lat-input"
            type="number"
            step="0.001"
            min={-90}
            max={90}
            value={input.latitude}
            onChange={(e) =>
              setInput({ locationKey: null, locationName: '직접 입력', latitude: Number(e.target.value) })
            }
            className="mt-1 w-24 bg-slate-800 text-slate-100 px-2 py-1 rounded border border-slate-700 focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          경도
          <input
            data-testid="controls-lon-input"
            type="number"
            step="0.001"
            min={-180}
            max={180}
            value={input.longitude}
            onChange={(e) =>
              setInput({ locationKey: null, locationName: '직접 입력', longitude: Number(e.target.value) })
            }
            className="mt-1 w-24 bg-slate-800 text-slate-100 px-2 py-1 rounded border border-slate-700 focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          날짜
          <input
            data-testid="controls-date-input"
            type="date"
            value={input.date}
            onChange={(e) => useStore.getState().setNightDate(e.target.value)}
            className="mt-1 bg-slate-800 text-slate-100 px-2 py-1 rounded border border-slate-700 focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>

        <label className="flex flex-col text-xs text-slate-400">
          시간
          <input
            data-testid="controls-time-input"
            type="time"
            value={input.time}
            onChange={(e) => setInput({ time: e.target.value })}
            className="mt-1 bg-slate-800 text-slate-100 px-2 py-1 rounded border border-slate-700 focus-visible:ring-2 focus-visible:ring-amber-400"
          />
        </label>

        <label className="flex flex-col text-xs text-slate-400 grow min-w-[180px]">
          <span className="flex items-center gap-2">
            광공해 <span className="text-slate-200 font-medium">Bortle {input.bortle}</span>
            <span className="text-slate-500">
              ({BORTLE_DESCRIPTION[input.bortle]})
            </span>
            {limitingMag !== undefined && (
              <span className="text-amber-400">한계 등급 {limitingMag.toFixed(1)}</span>
            )}
          </span>
          <input
            data-testid="controls-bortle-slider"
            type="range"
            min={1}
            max={9}
            step={1}
            value={input.bortle}
            onChange={(e) => setInput({ bortle: Number(e.target.value) })}
            className="mt-1 accent-amber-400"
          />
        </label>
      </div>
    </section>
  );
}
