/** Works out what a tournament in the lobby is worth right now. */
export interface Listing { guarantee: number; entries: number; buyin: number; first?: number }
export type Call = 'play' | 'decent' | 'skip' | 'big';
export interface Verdict { call: Call; back: number; pool: number; goneAt: number; share: number; firstX?: number; reason: string }

/** Most sites price a buy-in as 10 to the prize pool plus 1 in fees. */
export const TO_POOL = 10 / 11;
export const MAX_SHARE = 0.1;
export const COMFY_SHARE = 0.05;

export function judge(l: Listing, bankroll: number): Verdict | null {
  if (!(l.buyin > 0) || !(l.entries > 0) || !(l.guarantee >= 0)) return null;
  const pool = Math.max(l.guarantee, l.entries * l.buyin * TO_POOL);
  const back = pool / l.entries / l.buyin;
  const goneAt = Math.floor(l.guarantee / l.buyin);
  const share = bankroll > 0 ? l.buyin / bankroll : Infinity;
  const firstX = l.first ? l.first / l.buyin : undefined;
  const room = Math.max(0, goneAt - l.entries);
  const base = { back, pool, goneAt, share, firstX };
  if (share > MAX_SHARE) {
    const value = back >= 1 ? 'The value is there, but one' : 'One';
    return { ...base, call: 'big', reason: `${value} entry would be ${Number.isFinite(share) ? `${Math.round(share * 100)}%` : 'more than all'} of your bankroll.` };
  }
  if (back < 1) return { ...base, call: 'skip', reason: 'Enough people are in that you just pay the usual fee, with nothing extra back.' };
  if (back < 1.15) return { ...base, call: 'decent', reason: `Slightly in your favor. ${room} more ${room === 1 ? 'entry' : 'entries'} and that's gone.` };
  return { ...base, call: 'play', reason: `The guarantee is bigger than what players have paid in. It stays good for ${room} more ${room === 1 ? 'entry' : 'entries'}.` };
}
export const CALLS: Record<Call, string> = { play: 'Play', decent: 'Decent', skip: 'Skip', big: 'Too big' };
