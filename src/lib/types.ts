export type Kind = 'regular' | 'bounty' | 'mystery' | 'satellite';
export const KINDS: [Kind, string][] = [['regular', 'Regular'], ['bounty', 'Bounty'], ['mystery', 'Mystery bounty'], ['satellite', 'Satellite']];

export interface Tournament {
  id: string;
  date: string; // YYYY-MM-DD
  buyin: number;
  prize: number;
  name?: string;
  kind?: Kind;
  place?: number;
  level?: string;
  notes?: string;
}

/** A stretch of play with its own bankroll. A tournament belongs to the last run that had started by its date. */
export interface Run {
  id: string;
  name: string;
  start: string;
  bankroll: number | null; // null: the starting amount was never written down
}

export interface Tracker {
  updated: string;
  runs: Run[];
  tournaments: Tournament[];
}
