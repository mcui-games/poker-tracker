import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyChanges, NO_CHANGES, parseTracker, prune, serialize } from './data';
import { byBuyin, byMonth, chipStacks, inRun, longestDry, runningTotal, summarize } from './derived';
import { ordinal } from './format';
import { judge } from './lobby';
import { parseHash } from './router';
import type { Tournament } from './types';

const raw = readFileSync('public/data/tracker.json', 'utf8');
const t = parseTracker(JSON.parse(raw));
const old = t.tournaments.filter((x) => x.date < '2026-12-27');
const mk = (o: Partial<Tournament>): Tournament => ({ id: 'n-1', date: '2026-12-28', buyin: 5.5, prize: 0, ...o });

describe('history', () => {
  it('matches the spreadsheet it came from', () => {
    const s = summarize(old);
    expect(s).toMatchObject({ played: 141, cashed: 19, buyins: 2428, prizes: 2864.84, net: 436.84 });
    expect(runningTotal({ ...t, tournaments: old }).at(-1)?.total).toBe(436.84);
  });
  it('groups add back up to the whole', () => {
    for (const g of [byMonth(old), byBuyin(old)]) expect(g.reduce((n, x) => n + x.s.played, 0)).toBe(141);
  });
  it('keeps each run separate', () => {
    expect(t.runs.slice(0, 2).map((r) => summarize(inRun({ ...t, tournaments: old }, r)).net)).toEqual([516.24, -79.4]);
  });
  it('finds the longest stretch without a cash', () => {
    expect(longestDry([0, 5, 0, 0, 0, 5, 0].map((prize) => mk({ prize })))).toBe(3);
  });
  it('round-trips through export', () => expect(parseTracker(JSON.parse(serialize(t)))).toEqual(t));
});

describe('changes made on the site', () => {
  it('adds, edits and removes', () => {
    const c = { saved: { 'n-1': mk({}), t001: { ...old[0], prize: 9 } }, removed: ['t002'] };
    const r = applyChanges(t, c);
    expect(r.tournaments).toHaveLength(t.tournaments.length);
    expect(r.tournaments.find((x) => x.id === 't001')?.prize).toBe(9);
    expect(prune(c, r)).toEqual(NO_CHANGES);
    expect(prune(c, t)).toEqual(c);
  });
  it('rejects bad data', () => {
    expect(() => parseTracker({ runs: [], tournaments: [] })).toThrow();
    expect(() => parseTracker({ runs: t.runs, tournaments: [mk({ buyin: -1 })] })).toThrow();
    expect(() => parseTracker({ runs: t.runs, tournaments: [mk({}), mk({})] })).toThrow();
  });
});

describe('lobby', () => {
  it('calls it by value and by bankroll', () => {
    expect(judge({ guarantee: 5000, entries: 350, buyin: 5.5 }, 100)).toMatchObject({ call: 'play', goneAt: 909 });
    expect(judge({ guarantee: 5000, entries: 350, buyin: 5.5 }, 100)!.back).toBeCloseTo(2.6, 2);
    expect(judge({ guarantee: 4000, entries: 1150, buyin: 3.3 }, 100)?.call).toBe('decent');
    expect(judge({ guarantee: 5550, entries: 1110, buyin: 5.5 }, 100)?.call).toBe('skip');
    expect(judge({ guarantee: 100000, entries: 1348, buyin: 25 }, 100)?.call).toBe('big');
    expect(judge({ guarantee: 100, entries: 0, buyin: 1 }, 100)).toBeNull();
  });
});

describe('small things', () => {
  it('stacks chips to the exact amount', () => {
    for (let n = 0; n < 3000; n += 7) expect(chipStacks(n).reduce((a, c) => a + c.value * c.count, 0)).toBe(n);
    expect(chipStacks(100)).toEqual([{ value: 1, count: 10 }, { value: 5, count: 8 }, { value: 25, count: 2 }]);
  });
  it('writes ordinals', () => expect([1, 2, 3, 4, 11, 12, 22, 113].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '22nd', '113th']));
  it('falls back to the table page', () => { expect(parseHash('#/lobby')).toBe('lobby'); expect(parseHash('#/nope')).toBe('table'); });
});
