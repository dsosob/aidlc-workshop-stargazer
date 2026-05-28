import { useEffect } from 'react';
import { apiClient, mapErrorToMessage } from '../api/client';
import { useStore } from '../store';
import { buildIsoUTC } from '../utils/time';

const DEBOUNCE_MS = 300;

/**
 * Subscribe to form input changes; after a 300ms debounce, call
 * `POST /api/observe` and write the result into the store. On failure,
 * keep the last good response and surface a Korean toast (US-9.1).
 */
export function useObserve(): void {
  const latitude = useStore((s) => s.input.latitude);
  const longitude = useStore((s) => s.input.longitude);
  const date = useStore((s) => s.input.date);
  const time = useStore((s) => s.input.time);
  const bortle = useStore((s) => s.input.bortle);

  const setResponse = useStore((s) => s.setResponse);
  const setError = useStore((s) => s.setError);
  const setLoading = useStore((s) => s.setLoading);

  useEffect(() => {
    // Validate before any async work — UX-side validation (FR-9).
    if (
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setError('위도/경도 값이 범위를 벗어났습니다.');
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      try {
        const datetime_utc = buildIsoUTC(date, time);
        const result = await apiClient.observe({
          latitude,
          longitude,
          datetime_utc,
          bortle_class: bortle,
        });
        if (cancelled) return;
        setResponse(result);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(mapErrorToMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [latitude, longitude, date, time, bortle, setResponse, setError, setLoading]);
}
