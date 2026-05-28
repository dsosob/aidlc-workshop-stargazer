import { useStore } from '../store';

export function Header(): JSX.Element {
  const locationName = useStore((s) => s.input.locationName);
  const time = useStore((s) => s.input.time);

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800 text-slate-200">
      <h1 className="text-xl font-bold flex items-center gap-2">
        <span aria-hidden="true">🌟</span>
        <span>StarGazer</span>
      </h1>
      <div className="flex items-center gap-4 text-sm text-slate-400">
        <span className="flex items-center gap-1">
          <span aria-hidden="true">📍</span>
          {locationName}
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden="true">🕐</span>
          {time}
        </span>
      </div>
    </header>
  );
}
