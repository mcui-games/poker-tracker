import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Point } from '../lib/derived';
import { net } from '../lib/derived';
import { day, sign, amt, whole } from '../lib/format';
import { Rivs } from './ui';

function ticks(lo: number, hi: number): number[] {
  const raw = (hi - lo) / 4 || 1, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.999; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

/** Running total after every tournament, with a divider wherever a new bankroll starts. */
export function TotalChart({ points, label }: { points: Point[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  const [on, setOn] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, el.clientWidth)));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const h = w < 560 ? 240 : 300, L = 46, R = 14, T = 26, B = 26;
  const vals = [0, ...points.map((p) => p.total)];
  // A small dip under zero fits in the bottom margin, so it doesn't need its own gridline.
  const min = Math.min(...vals), max = Math.max(...vals);
  const ys = ticks(min > -0.05 * max ? 0 : min, max), lo = ys[0], hi = ys[ys.length - 1];
  const x = (i: number) => L + (i / Math.max(1, points.length)) * (w - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const starts = points.map((p, i) => ({ run: p.run, i })).filter((s, k, a) => !k || a[k - 1].run.id !== s.run.id);
  const peak = vals.indexOf(Math.max(...vals)), end = points.length;
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setOn(Math.max(1, Math.min(end, Math.round(((px - L) / (w - L - R)) * end))));
  };
  const p = on ? points[on - 1] : null;
  return (
    <div className="chart" ref={box}>
      <svg width={w} height={h} role="img" aria-label={label} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setOn(null)}>
        {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className={v === 0 ? 'zero' : 'grid'} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v < 0 ? '−' : ''}{whole(Math.abs(v))}</text></g>)}
        {starts.map((s, k) => {
          const x0 = x(s.i), room = x(starts[k + 1]?.i ?? end) - x0;
          return <g key={s.run.id}>{k > 0 && <line x1={x0} x2={x0} y1={T - 12} y2={h - B} className="run-line" />}
            {(room > 90 || k === starts.length - 1) && <text x={room > 90 ? x0 + 5 : w - R} textAnchor={room > 90 ? 'start' : 'end'} y={T - 12} className="run-name">{s.run.name}</text>}</g>;
        })}
        <path d={line} className="line" />
        {peak > 0 && peak < end && <><circle cx={x(peak)} cy={y(vals[peak])} r="4" className="dot" /><text x={x(peak) + 9} y={y(vals[peak]) + 1} className="mark">Peak {sign(vals[peak])}{amt(vals[peak])}</text></>}
        <circle cx={x(end)} cy={y(vals[end])} r="4.5" className="dot" />
        <text x={x(end)} y={y(vals[end]) - 12} textAnchor="end" className="mark">Now {sign(vals[end])}{amt(vals[end])}</text>
        <text x={L} y={h - 6}>1st tournament</text><text x={w - R} y={h - 6} textAnchor="end">{whole(end)} played</text>
        {p && on && <><line x1={x(on)} x2={x(on)} y1={T} y2={h - B} className="cross" /><circle cx={x(on)} cy={y(p.total)} r="5" className="dot dot--on" /></>}
      </svg>
      {p && on && (
        <div className="tip" style={{ left: Math.max(4, Math.min(w - 184, x(on) + (x(on) > w / 2 ? -190 : 14))), top: T }}>
          <b><Rivs n={p.total} signed /></b><span>{day(p.t.date)}</span><span>In for <Rivs n={p.t.buyin} />, {p.t.prize ? <>won <Rivs n={p.t.prize} /></> : 'no cash'}</span><span>Result <Rivs n={net(p.t)} signed /></span>
        </div>
      )}
    </div>
  );
}
