import { useStore } from '../store';

export function Header(): JSX.Element {
  const locationName = useStore((s) => s.input.locationName);
  const time = useStore((s) => s.input.time);

  return (
    <header className="relative">
      <div className="flex items-center justify-between px-4 md:px-6 py-4 backdrop-blur-md bg-slate-950/40">
        <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2 logo-glow">
          <span aria-hidden="true">🌟</span>
          <span className="aurora-text">StarGazer</span>
        </h1>
        <div className="flex items-center gap-4 text-sm text-slate-300">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true">📍</span>
            {locationName}
          </span>
          <span className="flex items-center gap-1.5 font-mono">
            <span aria-hidden="true">🕐</span>
            {time}
          </span>
        </div>
      </div>
      <div className="aurora-divider" />
    </header>
  );
}
