/** Time helpers — KST ↔ UTC and friendly formatting. */

export const KST_OFFSET_HOURS = 9;
const KST_OFFSET_MS = KST_OFFSET_HOURS * 3_600_000;

/** Build an ISO 8601 UTC string from KST date+time inputs. */
export function buildIsoUTC(dateKst: string, timeKst: string): string {
  // dateKst: 'YYYY-MM-DD'
  // timeKst: 'HH:MM'
  const local = new Date(`${dateKst}T${timeKst}:00+09:00`);
  return local.toISOString();
}

/**
 * "Today" in KST as 'YYYY-MM-DD'.
 *
 * Implementation: shift the UTC moment by +9h, then read the UTC fields. This
 * gives the KST calendar date regardless of the host's local timezone.
 */
export function todayKstYYYYMMDD(): string {
  const kst = new Date(Date.now() + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Current KST time as 'HH:MM'. */
export function nowKstHHMM(): string {
  const kst = new Date(Date.now() + KST_OFFSET_MS);
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Format an ISO datetime string as 'HH:MM' in KST. */
export function formatHHMM(iso: string | null): string {
  if (iso === null) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Seoul',
    hour12: false,
  });
}

/** Format an ISO datetime as 'MM/DD HH:MM' in KST. */
export function formatMonthDayHHMM(iso: string | null): string {
  if (iso === null) return '—';
  const d = new Date(iso);
  const md = d.toLocaleDateString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Seoul',
  });
  const hm = d.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Seoul',
    hour12: false,
  });
  // ko-KR formats like '05. 28.' → strip dots, use '/'
  const cleaned = md.replace(/\.\s?/g, '/').replace(/\/$/, '');
  return `${cleaned} ${hm}`;
}

/** Convert ISO string to total minutes since the Unix epoch (UTC). */
export function isoToTotalMinutes(iso: string): number {
  return Math.floor(new Date(iso).getTime() / 60_000);
}

/**
 * Convert total minutes since the Unix epoch to KST date/time strings.
 *
 * Implementation: shift the UTC moment by +9h, then read the UTC fields.
 * This is independent of the host's local timezone.
 */
export function totalMinutesToKst(totalMin: number): { date: string; time: string } {
  const ms = totalMin * 60_000;
  const kst = new Date(ms + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const day = String(kst.getUTCDate()).padStart(2, '0');
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${day}`, time: `${hh}:${mm}` };
}
