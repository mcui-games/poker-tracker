import type { ReactNode } from 'react';
import { href, type Page } from '../lib/router';
import { RivMark } from './ui';

const NAV: [Page, string][] = [['table', 'Table'], ['log', 'Log'], ['lobby', 'Lobby'], ['stats', 'Stats']];

export function Shell({ page, children }: { page: Page; children: ReactNode }) {
  return (
    <div className="wrap">
      <header className="header">
        <a className="brand" href={href('table')}><span className="brand-chip"><RivMark className="brand-riv" /></span>River Room</a>
        <nav aria-label="Pages">
          {NAV.map(([p, label]) => <a key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}>{label}</a>)}
        </nav>
      </header>
      <main>{children}</main>
      <footer>Low-stakes tournaments, played for fun. Amounts are in rivs (<RivMark />), a made-up currency.</footer>
    </div>
  );
}
