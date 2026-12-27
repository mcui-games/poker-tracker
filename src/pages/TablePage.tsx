import { Chips } from '../components/Chips';
import { Deal } from '../components/Deal';
import { TotalChart } from '../components/TotalChart';
import { Facts, Rivs, Section } from '../components/ui';
import { inRun, longestDry, round2, runningTotal, summarize } from '../lib/derived';
import { day, pct, whole } from '../lib/format';
import { COMFY_SHARE } from '../lib/lobby';
import { href } from '../lib/router';
import type { Tracker } from '../lib/types';

export function TablePage({ t }: { t: Tracker }) {
  const run = t.runs[t.runs.length - 1];
  const now = summarize(inRun(t, run)), all = summarize(t.tournaments);
  const bankroll = round2((run.bankroll ?? 0) + now.net);
  return (
    <>
      <section className="table" aria-label="Current bankroll">
        <div className="felt">
          <div className="pot">
            <h1>{run.name}</h1>
            <p className="pot-num"><Rivs n={bankroll} /></p>
            <p className="pot-sub">Started with <Rivs n={run.bankroll ?? 0} /> on {day(run.start)}</p>
          </div>
          <Chips amount={bankroll} />
          <Facts items={[
            ['Result', <Rivs n={now.net} signed />],
            ['Played', whole(now.played)],
            ['Cashed', whole(now.cashed)],
            ['Comfortable buy-in', <Rivs n={round2(Math.max(0, bankroll) * COMFY_SHARE)} />, 'or less'],
          ]} />
        </div>
      </section>
      {now.played === 0 && <p className="nudge">No tournaments on this bankroll yet. <a href={`${href('log')}?new`}>Log the first one</a></p>}

      <Section title="All time">
        <Facts items={[
          ['Net result', <Rivs n={all.net} signed />, `${pct(all.roi)} return on buy-ins`],
          ['Tournaments', whole(all.played), <>average buy-in <Rivs n={round2(all.avgBuyin)} /></>],
          ['Cashed', pct(all.cashRate, 1), `${all.cashed} of ${all.played}`],
          ['Longest dry spell', whole(longestDry(t.tournaments)), 'in a row without a cash'],
        ]} />
        <TotalChart points={runningTotal(t)} label={`Running total over ${all.played} tournaments, now ${all.net} rivs`} />
      </Section>

      <Section title="Every tournament you've played" aside="Face up means it paid">
        <Deal list={t.tournaments} />
      </Section>
    </>
  );
}
