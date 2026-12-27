import { chipStacks } from '../lib/derived';
import { whole } from '../lib/format';

const LOOK: Record<number, [body: string, side: string, spot: string]> = {
  1: ['#E9E3D3', '#C9C2AF', '#5C7F9E'],
  5: ['#C76A5B', '#A04F43', '#F0E9DA'],
  25: ['#5E9C7E', '#457A61', '#F0E9DA'],
  100: ['#3B4457', '#2A3142', '#E3C48E'],
  500: ['#8A6BA8', '#6C5287', '#F0E9DA'],
};
const W = 58, RY = 12, H = 9;

function Chip({ x, y, value, top }: { x: number; y: number; value: number; top: boolean }) {
  const [body, side, spot] = LOOK[value];
  const r = W / 2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-r} 0v${H}a${r} ${RY} 0 0 0 ${W} 0v${-H}`} fill={side} />
      {[-0.62, 0, 0.62].map((k) => {
        const cx = k * r, w = k ? 7 : 10, dip = Math.sqrt(1 - k * k) * RY;
        return <path key={k} d={`M${cx - w / 2} ${dip}h${w}v${H}h${-w}z`} fill={spot} opacity=".85" />;
      })}
      <ellipse rx={r} ry={RY} fill={body} stroke={side} strokeWidth="1" />
      {top && <>
        {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + 0.39; return <ellipse key={i} cx={Math.cos(a) * r * 0.84} cy={Math.sin(a) * RY * 0.84} rx="4" ry="1.7" fill={spot} opacity=".9" />; })}
        <ellipse rx={r * 0.62} ry={RY * 0.62} fill={side} opacity=".55" />
        <text textAnchor="middle" y="4" className="chip-num" fill={value === 1 ? '#2B3B3A' : '#F5F0E3'} transform="scale(1 .72)">{value}</text>
      </>}
    </g>
  );
}

/** The bankroll as real stacks of chips. Changes shape as the bankroll does. */
export function Chips({ amount }: { amount: number }) {
  const stacks = chipStacks(amount).flatMap(({ value, count }) => {
    const parts: { value: number; count: number }[] = [];
    for (let left = count; left > 0; left -= 12) parts.push({ value, count: Math.min(12, left) });
    return parts;
  }).reverse().slice(0, 8);
  const gap = 66, width = Math.max(1, stacks.length) * gap + 14, tall = Math.max(1, ...stacks.map((s) => s.count));
  const height = tall * H + RY * 2 + 26;
  return (
    <svg className="chips" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Chip stacks worth ${whole(Math.floor(amount))} rivs`}>
      {stacks.map((s, i) => {
        const x = 7 + gap * i + gap / 2, base = height - RY - H - 4 - (i % 2) * 9;
        return (
          <g key={i}>
            <ellipse cx={x + 3} cy={base + H + 3} rx={W / 2 + 3} ry={RY + 2} fill="#0E2422" opacity=".45" />
            {Array.from({ length: s.count }, (_, k) => <Chip key={k} x={x + [0, 1.4, -1, 0.6, -1.6][(k * 3 + i) % 5]} y={base - k * H} value={s.value} top={k === s.count - 1} />)}
          </g>
        );
      })}
    </svg>
  );
}
