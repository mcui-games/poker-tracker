import { byMonth, net } from '../lib/derived';
import { amt, day, month, whole } from '../lib/format';
import { href } from '../lib/router';
import type { Tournament } from '../lib/types';

/** Every tournament as a card: face down for no cash, face up with the prize when it paid. */
export function Deal({ list }: { list: Tournament[] }) {
  return (
    <div className="deal">
      {byMonth(list).map((g) => (
        <div className="deal-row" key={g.key}>
          <p className="deal-month">{month(g.key)}<small>{g.s.cashed} of {g.s.played} paid</small></p>
          <div className="deal-cards">
            {g.list.map((t) => t.prize > 0
              ? <a key={t.id} href={`${href('log')}?t=${t.id}`} className={`card card--up${t.prize >= 100 ? ' card--big' : ''}`} title={`${day(t.date)}: won ${amt(t.prize)}, up ${amt(net(t))}`} aria-label={`${day(t.date)}, won ${amt(t.prize)} rivs`}>{whole(Math.round(t.prize))}</a>
              : <span key={t.id} className="card" title={`${day(t.date)}: ${amt(t.buyin)} buy-in, no cash`} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
