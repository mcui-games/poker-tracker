import { KINDS, type Kind, type Run, type Tournament, type Tracker } from './types';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDate = (v: unknown): v is string => typeof v === 'string' && DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const money = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

export function parseTournament(v: unknown): Tournament {
  if (!isObj(v)) throw new Error('A tournament is not an object.');
  const { id, date, buyin, prize, place, kind } = v;
  if (typeof id !== 'string' || !id) throw new Error('A tournament has no id.');
  if (!isDate(date)) throw new Error(`Tournament ${id} has a bad date.`);
  if (!money(buyin) || !money(prize)) throw new Error(`Tournament ${id} has a bad buy-in or prize.`);
  const t: Tournament = { id, date, buyin, prize };
  const name = text(v.name, 80), level = text(v.level, 20), notes = text(v.notes, 2000);
  if (name) t.name = name;
  if (KINDS.some(([k]) => k === kind)) t.kind = kind as Kind;
  if (typeof place === 'number' && Number.isInteger(place) && place > 0) t.place = place;
  if (level) t.level = level;
  if (notes) t.notes = notes;
  return t;
}

export function parseTracker(v: unknown): Tracker {
  if (!isObj(v) || !Array.isArray(v.runs) || !Array.isArray(v.tournaments)) throw new Error('tracker.json is not in the expected format.');
  const runs: Run[] = v.runs.map((r: unknown) => {
    if (!isObj(r) || typeof r.id !== 'string' || typeof r.name !== 'string' || !isDate(r.start) || !(r.bankroll === null || money(r.bankroll))) throw new Error('A run is not in the expected format.');
    return { id: r.id, name: r.name, start: r.start, bankroll: r.bankroll };
  });
  if (!runs.length) throw new Error('tracker.json has no runs.');
  const tournaments = v.tournaments.map(parseTournament);
  if (new Set(tournaments.map((t) => t.id)).size !== tournaments.length) throw new Error('Two tournaments share an id.');
  return { updated: isDate(v.updated) ? v.updated : runs[0].start, runs: runs.sort((a, b) => a.start.localeCompare(b.start)), tournaments: byDate(tournaments) };
}

/** Oldest first; same-day tournaments keep the order they were logged in. */
export const byDate = (ts: Tournament[]) => [...ts].sort((a, b) => a.date.localeCompare(b.date));

export async function loadTracker(): Promise<Tracker> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/tracker.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`tracker.json returned ${res.status}.`);
  return parseTracker(await res.json());
}

/* ---- Changes made on the site, kept in this browser until they are published ---- */

export interface Changes { saved: Record<string, Tournament>; removed: string[] }
export const NO_CHANGES: Changes = { saved: {}, removed: [] };

const same = (a: Tournament, b: Tournament) =>
  (['date', 'buyin', 'prize', 'name', 'kind', 'place', 'level', 'notes'] as const).every((k) => a[k] === b[k]);

/** Drops changes the published file already has, so an export that got published clears itself. */
export function prune(c: Changes, t: Tracker): Changes {
  const live = new Map(t.tournaments.map((x) => [x.id, x]));
  return {
    saved: Object.fromEntries(Object.entries(c.saved).filter(([id, x]) => { const l = live.get(id); return !l || !same(l, x); })),
    removed: c.removed.filter((id) => live.has(id)),
  };
}

export function applyChanges(t: Tracker, c: Changes): Tracker {
  const gone = new Set(c.removed);
  const known = new Set(t.tournaments.map((x) => x.id));
  const list = t.tournaments.map((x) => c.saved[x.id] ?? x).concat(Object.values(c.saved).filter((x) => !known.has(x.id)));
  return { ...t, tournaments: byDate(list.filter((x) => !gone.has(x.id))) };
}

export const countChanges = (c: Changes) => Object.keys(c.saved).length + c.removed.length;

const KEY = 'river-room:changes';
export function readChanges(): Changes {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isObj(v) || !isObj(v.saved) || !Array.isArray(v.removed)) return NO_CHANGES;
    const saved = Object.values(v.saved).map(parseTournament);
    return { saved: Object.fromEntries(saved.map((x) => [x.id, x])), removed: v.removed.filter((x): x is string => typeof x === 'string') };
  } catch { return NO_CHANGES; }
}
/** Returns false when the browser won't store it (private window, storage full). */
export function writeChanges(c: Changes): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch { return false; }
}

/** One tournament per line, so changes read clearly in a diff. */
export function serialize(t: Tracker): string {
  const lines = (xs: unknown[]) => xs.map((x) => `    ${JSON.stringify(x)}`).join(',\n');
  return `{\n  "updated": ${JSON.stringify(t.updated)},\n  "runs": [\n${lines(t.runs)}\n  ],\n  "tournaments": [\n${lines(t.tournaments)}\n  ]\n}\n`;
}
