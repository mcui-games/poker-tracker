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

export interface Tracker {
  updated: string;
  tournaments: Tournament[];
}
