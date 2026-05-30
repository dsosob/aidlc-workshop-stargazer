import { useEffect } from 'react';
import { apiClient, mapErrorToMessage } from './api/client';
import { ConstellationDetail } from './components/ConstellationDetail';
import { Controls } from './components/Controls';
import { Header } from './components/Header';
import { InfoPanel } from './components/InfoPanel';
import { SkyMap } from './components/SkyMap';
import { TimeSlider } from './components/TimeSlider';
import { Toast } from './components/Toast';
import { Top3Panel } from './components/Top3Panel';
import { useObserve } from './hooks/useObserve';
import { useStore } from './store';

export function App(): JSX.Element {
  const setLocations = useStore((s) => s.setLocations);
  const setError = useStore((s) => s.setError);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .listLocations()
      .then((list) => {
        if (cancelled) return;
        setLocations(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(mapErrorToMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [setLocations, setError]);

  useObserve();

  const lastResponse = useStore((s) => s.lastResponse);
  const isLoading = useStore((s) => s.isLoading);
  const selectedCode = useStore((s) => s.selectedCode);
  const select = useStore((s) => s.selectConstellation);

  return (
    <div className="min-h-screen text-slate-100 flex flex-col relative">
      {/* Distant tiny star field */}
      <div className="starfield" aria-hidden="true" />

      {/* Aurora ambient blobs */}
      <div className="aurora-layer" aria-hidden="true">
        <div className="aurora-blob indigo" />
        <div className="aurora-blob violet" />
        <div className="aurora-blob cyan" />
        <div className="aurora-blob pink" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        <Controls />
        {lastResponse && <TimeSlider sun={lastResponse.sun} />}

        <main className="flex-1 p-4 grid gap-4 md:grid-cols-[1fr_320px]">
          <div className="glass-panel rounded-2xl p-3 relative">
            <SkyMap data={lastResponse} highlightCode={selectedCode} onSelect={select} />
            {isLoading && (
              <span className="absolute top-3 left-3 text-xs text-slate-300/80 px-2 py-0.5 rounded-full bg-slate-900/40 backdrop-blur">
                불러오는 중...
              </span>
            )}
            {!lastResponse && !isLoading && (
              <p className="text-center text-slate-400 py-12">
                관측 정보를 불러오는 중입니다. 백엔드 서버가 켜져 있는지 확인해 주세요.
              </p>
            )}
          </div>

          <aside className="space-y-4">
            {lastResponse ? (
              <>
                <InfoPanel sun={lastResponse.sun} moon={lastResponse.moon} />
                <Top3Panel
                  top3={lastResponse.top3}
                  constellations={lastResponse.constellations}
                  onSelect={select}
                  highlightCode={selectedCode}
                />
              </>
            ) : (
              <div className="glass-panel rounded-2xl p-4 text-slate-400 text-sm">대기 중...</div>
            )}
          </aside>
        </main>

        {/* Constellation detail — full-width drawer below main */}
        <ConstellationDetail />

        <Toast />
      </div>
    </div>
  );
}
