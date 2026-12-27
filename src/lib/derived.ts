import type { Run, Tournament, Tracker } from './types';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = (xs: number[]) => round2(xs.reduce((a, b) => a + b, 0));
export const net = (t: Tournament) => round2(t.prize - t.buyin);

export interface Summary { played: number; cashed: number; buyins: number; prizes: number; net: number; roi: number; cashRate: number; avgBuyin: number }
export function summarize(ts: Tournament[]): Summary {
  const buyins = sum(ts.map((t) => t.buyin)), prizes = sum(ts.map((t) => t.prize));
  const cashed = ts.filter((t) => t.prize > 0).length, n = round2(prizes - buyins);
  return { played: ts.length, cashed, buyins, prizes, net: n, roi: buyins ? n / buyins : 0, cashRate: ts.length ? cashed / ts.length : 0, avgBuyin: ts.length ? buyins / ts.length : 0 };
}

export const runOf = (runs: Run[], date: string): Run => [...runs].reverse().find((r) => r.start <= date) ?? runs[0];
export const inRun = (t: Tracker, run: Run) => t.tournaments.filter((x) => runOf(t.runs, x.date).id === run.id);

export interface Point { t: Tournament; total: number; run: Run }
/** Running total after each tournament, across every run. */
export function runningTotal(t: Tracker): Point[] {
  let total = 0;
  return t.tournaments.map((x) => { total = round2(total + net(x)); return { t: x, total, run: runOf(t.runs, x.date) }; });
}

export interface Group { key: string; list: Tournament[]; s: Summary }
export function byMonth(ts: Tournament[]): Group[] {
  const m = new Map<string, Tournament[]>();
  for (const t of ts) { const k = t.date.slice(0, 7); m.set(k, [...(m.get(k) ?? []), t]); }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => ({ key, list, s: summarize(list) }));
}

export const BANDS: [string, number, number][] = [['Under 10', 0, 10], ['10 to 14.99', 10, 15], ['15 to 19.99', 15, 20], ['20 to 24.99', 20, 25], ['25 and up', 25, Infinity]];
export const byBuyin = (ts: Tournament[]): Group[] =>
  BANDS.map(([key, lo, hi]) => { const list = ts.filter((t) => t.buyin >= lo && t.buyin < hi); return { key, list, s: summarize(list) }; });

/** Most tournaments in a row without a cash. */
export function longestDry(ts: Tournament[]): number {
  let best = 0, cur = 0;
  for (const t of ts) { cur = t.prize > 0 ? 0 : cur + 1; best = Math.max(best, cur); }
  return best;
}

/** Splits an amount into chips the way a player would stack them: plenty of small ones, big ones for the rest. */
export const CHIPS = [1, 5, 25, 100, 500] as const;
export function chipStacks(amount: number): { value: number; count: number }[] {
  let left = Math.max(0, Math.floor(amount));
  const out: { value: number; count: number }[] = [];
  const spare = [9, 5, 4, 5];
  CHIPS.forEach((v, i) => {
    const next = CHIPS[i + 1];
    let count = Math.floor(left / v);
    if (next) {
      const ratio = next / v, need = count % ratio;
      let want = need;
      while (want < spare[i] && want + ratio <= count) want += ratio;
      count = want;
    }
    if (count) out.push({ value: v, count });
    left -= count * v;
  });
  return out;
}
