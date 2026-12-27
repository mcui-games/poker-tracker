import type { ReactNode } from 'react';
import { amt, amt2, sign } from '../lib/format';

/** The riv: a capital R crossed by two ripples of river. */
export function RivMark({ className = 'riv' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 18 22" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 20.5v-19h5.2a4.9 4.9 0 0 1 0 9.8H5.5M10.4 11.4l5 9.1" strokeWidth="2.5" />
      <path d="M1 7.2q2-1.8 4 0t4 0 4 0M1 11.4q2-1.8 4 0t4 0 4 0" strokeWidth="1.6" />
    </svg>
  );
}

/** An amount in rivs. `signed` adds + or − and the win / loss color. */
export function Rivs({ n, signed, fixed }: { n: number; signed?: boolean; fixed?: boolean }) {
  const tone = signed ? (n > 0 ? ' up' : n < 0 ? ' down' : '') : '';
  return (
    <span className={`rivs${tone}`}>
      {signed ? sign(n) : n < 0 ? '−' : ''}<RivMark />{(fixed ? amt2 : amt)(n)}<span className="sr-only"> rivs</span>
    </span>
  );
}

export function Section({ title, aside, children, id }: { title: string; aside?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="section" id={id}>
      <div className="section-head"><h2>{title}</h2>{aside && <div className="aside">{aside}</div>}</div>
      {children}
    </section>
  );
}

export function Facts({ items }: { items: [string, ReactNode, ReactNode?][] }) {
  return (
    <dl className="facts">
      {items.map(([k, v, sub]) => <div key={k}><dt>{k}</dt><dd>{v}{sub && <small>{sub}</small>}</dd></div>)}
    </dl>
  );
}
