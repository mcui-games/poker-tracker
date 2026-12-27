const nf = (min: number, max: number) => new Intl.NumberFormat('en-US', { minimumFractionDigits: min, maximumFractionDigits: max });
const F0 = nf(0, 0), F2 = nf(2, 2);
/** 100 stays 100, 436.84 keeps its cents. */
export const amt = (n: number) => (Number.isInteger(n) ? F0 : F2).format(Math.abs(n));
export const amt2 = (n: number) => F2.format(Math.abs(n));
export const whole = (n: number) => F0.format(n);
export const sign = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '');
export const pct = (n: number, d = 0) => `${n < 0 ? '−' : ''}${Math.abs(n * 100).toFixed(d)}%`;
const df = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' });
const D = df({ month: 'short', day: 'numeric', year: 'numeric' }), S = df({ month: 'short', day: 'numeric' }), M = df({ month: 'long', year: 'numeric' }), MS = df({ month: 'short' });
const at = (iso: string) => new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00Z`);
export const day = (iso: string) => D.format(at(iso));
export const dayShort = (iso: string) => S.format(at(iso));
export const month = (iso: string) => M.format(at(iso));
export const monthShort = (iso: string) => MS.format(at(iso));
export const ordinal = (n: number) => { const t = n % 100; return n + (t > 10 && t < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'); };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
