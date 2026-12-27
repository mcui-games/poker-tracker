import { Chips } from '../components/Chips';
import { Deal } from '../components/Deal';
import { TotalChart } from '../components/TotalChart';
import { Facts, Rivs, Section } from '../components/ui';
import { longestDry, round2, runningTotal, summarize } from '../lib/derived';
import { month, pct, whole } from '../lib/format';
import { COMFY_SHARE } from '../lib/lobby';
import type { Tracker } from '../lib/types';

export function TablePage({ t }: { t: Tracker }) {
  const ts = t.tournaments, all = summarize(ts);
  return (
    <>
      <section className="table" aria-label="Current bankroll">
        <div className="felt">
          <div className="pot">
            <h1>Bankroll</h1>
            <p className="pot-num"><Rivs n={all.net} /></p>
            {ts.length > 0 && <p className="pot-sub">Built over {whole(all.played)} tournaments since {month(ts[0].date)}</p>}
          </div>
          <Chips amount={all.net} />
          <Facts items={[
            ['Return on buy-ins', pct(all.roi), <>average buy-in <Rivs n={round2(all.avgBuyin)} /></>],
            ['Cashed', pct(all.cashRate, 1), `${all.cashed} of ${all.played}`],
            ['Longest dry spell', whole(longestDry(ts)), 'in a row without a cash'],
            ['Comfortable buy-in', <Rivs n={round2(Math.max(0, all.net) * COMFY_SHARE)} />, 'or less'],
          ]} />
        </div>
      </section>

      <Section title="How it got here">
        <TotalChart points={runningTotal(ts)} label={`Bankroll over ${all.played} tournaments, now ${all.net} rivs`} />
      </Section>

      <Section title="Every tournament you've played" aside="Face up means it paid">
        <Deal list={ts} />
      </Section>
    </>
  );
}
