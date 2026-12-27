import { Facts, Rivs, Section } from '../components/ui';
import { byBuyin, byMonth, round2, summarize, type Group } from '../lib/derived';
import { day, month, ordinal, pct } from '../lib/format';
import { KINDS, type Tracker } from '../lib/types';

function Groups({ groups, head, label }: { groups: Group[]; head: string; label: (g: Group) => string }) {
  const max = Math.max(1, ...groups.map((g) => Math.abs(g.s.net)));
  return (
    <div className="scroll">
      <table className="groups">
        <thead><tr><th scope="col">{head}</th><th scope="col" className="num">Played</th><th scope="col" className="num">Cashed</th><th scope="col" className="num wide">Buy-ins</th><th scope="col" className="num wide">Prizes</th><th scope="col" className="num">Net</th><th scope="col" className="bar-col"><span className="sr-only">Net as a bar</span></th></tr></thead>
        <tbody>
          {groups.map((g) => (
            <tr key={g.key}>
              <th scope="row">{label(g)}</th>
              <td className="num">{g.s.played}</td><td className="num">{pct(g.s.cashRate)}</td>
              <td className="num wide"><Rivs n={g.s.buyins} fixed /></td><td className="num wide"><Rivs n={g.s.prizes} fixed /></td>
              <td className="num"><Rivs n={g.s.net} signed fixed /></td>
              <td className="bar-col" aria-hidden="true"><span className="bar"><i className={g.s.net < 0 ? 'neg' : 'pos'} style={{ width: `${(Math.abs(g.s.net) / max) * 50}%` }} /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatsPage({ t }: { t: Tracker }) {
  const ts = t.tournaments, all = summarize(ts);
  const top = [...ts].filter((x) => x.prize > 0).sort((a, b) => b.prize - a.prize).slice(0, 8);
  const top3 = round2(top.slice(0, 3).reduce((n, x) => n + x.prize, 0));
  const kinds: Group[] = KINDS.map(([k, name]) => { const list = ts.filter((x) => x.kind === k); return { key: name, list, s: summarize(list) }; }).filter((g) => g.list.length);
  return (
    <>
      <h1 className="page-title">Stats</h1>
      <Facts items={[
        ['Paid in', <Rivs n={all.buyins} />],
        ['Won back', <Rivs n={all.prizes} />],
        ['Average cash', <Rivs n={all.cashed ? round2(all.prizes / all.cashed) : 0} />],
        ['Without your top 3 prizes', <Rivs n={round2(all.net - top3)} signed />],
      ]} />
      <Section title="By buy-in"><Groups groups={byBuyin(ts)} head="Buy-in" label={(g) => g.key} /></Section>
      <Section title="By month"><Groups groups={byMonth(ts).reverse()} head="Month" label={(g) => month(g.key)} /></Section>
      {kinds.length > 0 && <Section title="By type"><Groups groups={kinds} head="Type" label={(g) => g.key} /></Section>}
      <Section title="Biggest cashes">
        <ol className="top">
          {top.map((x) => (
            <li key={x.id}>
              <span className="top-prize"><Rivs n={x.prize} /></span>
              <span>{x.name ?? `${day(x.date)}`}<small>{x.name && `${day(x.date)}, `}<Rivs n={x.buyin} /> buy-in{x.place ? `, finished ${ordinal(x.place)}` : ''}</small></span>
              <span className="top-x">{x.buyin > 0 && `${Math.round(x.prize / x.buyin)}x buy-in`}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
