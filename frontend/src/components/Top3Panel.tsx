import type { ConstellationOut } from '../types/api';

interface Top3PanelProps {
  top3: string[];
  constellations: ConstellationOut[];
  onSelect: (code: string) => void;
  highlightCode: string | null;
}

const RANK_GLYPH = ['🥇', '🥈', '🥉'];

export function Top3Panel({
  top3,
  constellations,
  onSelect,
  highlightCode,
}: Top3PanelProps): JSX.Element {
  const byCode = new Map(constellations.map((c) => [c.code, c] as const));

  return (
    <section className="glass-panel rounded-2xl p-4">
      <h2 className="text-base font-semibold mb-3 flex items-center gap-2 aurora-text">
        <span aria-hidden="true">⭐</span>
        베스트 별자리 Top 3
      </h2>
      {top3.length === 0 ? (
        <p className="text-slate-400 text-sm">관측 가능한 별자리가 없습니다.</p>
      ) : (
        <ol className="space-y-2">
          {top3.map((code, idx) => {
            const c = byCode.get(code);
            if (!c) return null;
            const isHi = code === highlightCode;
            return (
              <li key={code}>
                <button
                  type="button"
                  data-testid={`top3-card-${idx + 1}`}
                  onClick={() => onSelect(code)}
                  className={`group w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-all border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 ${
                    isHi
                      ? 'bg-gradient-to-r from-amber-300/30 via-fuchsia-400/20 to-cyan-300/20 border-amber-300/50 shadow-[0_0_24px_rgba(251,191,36,0.25)]'
                      : 'bg-slate-900/40 border-white/10 hover:border-white/25 hover:bg-slate-900/60'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="text-xl" aria-hidden="true">
                      {RANK_GLYPH[idx] ?? `${idx + 1}.`}
                    </span>
                    <span
                      className={`truncate font-medium ${isHi ? 'text-amber-100' : 'text-slate-100 group-hover:text-white'}`}
                    >
                      {c.name_ko}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-sm tabular-nums shrink-0 ${
                      isHi ? 'text-amber-200' : 'text-slate-300'
                    }`}
                  >
                    {c.score.toFixed(1)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
