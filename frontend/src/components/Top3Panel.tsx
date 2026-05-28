import type { ConstellationOut } from '../types/api';

interface Top3PanelProps {
  top3: string[];
  constellations: ConstellationOut[];
  onSelect: (code: string) => void;
  highlightCode: string | null;
}

export function Top3Panel({
  top3,
  constellations,
  onSelect,
  highlightCode,
}: Top3PanelProps): JSX.Element {
  const byCode = new Map(constellations.map((c) => [c.code, c] as const));

  return (
    <section className="bg-slate-900 rounded-lg p-4 text-slate-200 border border-slate-800">
      <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
        <span aria-hidden="true">⭐</span>
        베스트 별자리 Top 3
      </h2>
      {top3.length === 0 ? (
        <p className="text-slate-500 text-sm">관측 가능한 별자리가 없습니다.</p>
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
                  className={`w-full flex justify-between items-center px-3 py-2 rounded text-left transition-colors focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isHi
                      ? 'bg-amber-400 text-slate-900'
                      : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-bold">{idx + 1}.</span>
                    <span>{c.name_ko}</span>
                  </span>
                  <span className="font-mono text-sm">{c.score.toFixed(1)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
