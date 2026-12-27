import { useState } from 'react';
import { RivMark, Rivs, Section } from '../components/ui';
import { whole } from '../lib/format';
import { CALLS, COMFY_SHARE, judge, MAX_SHARE, type Call } from '../lib/lobby';
import { round2 } from '../lib/derived';

interface Row { id: string; name: string; guarantee: string; entries: string; buyin: string; first: string }
const BLANK: Row = { id: '', name: '', guarantee: '', entries: '', buyin: '', first: '' };
const KEY = 'river-room:lobby';
const ORDER: Call[] = ['play', 'decent', 'big', 'skip'];
/** Accepts "5000", "5,000", "5k" and "5.55K". */
export const toNum = (s: string) => { const m = s.trim().replace(/,/g, '').match(/^(\d*\.?\d+)\s*(k)?$/i); return m ? Number(m[1]) * (m[2] ? 1000 : 1) : NaN; };
const listing = (r: Row) => ({ guarantee: r.guarantee.trim() ? toNum(r.guarantee) : 0, entries: toNum(r.entries), buyin: toNum(r.buyin), first: r.first.trim() ? toNum(r.first) || undefined : undefined });

function load(): Row[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((r): r is Row => !!r && ['id', 'name', 'guarantee', 'entries', 'buyin', 'first'].every((k) => typeof (r as Record<string, unknown>)[k] === 'string')) : [];
  } catch { return []; }
}

export function LobbyPage({ bankroll }: { bankroll: number }) {
  const [form, setForm] = useState<Row>(BLANK);
  const [rows, setRows] = useState<Row[]>(load);
  const save = (r: Row[]) => { setRows(r); try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* the list just won't survive a reload */ } };
  const set = (k: keyof Row) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const v = judge(listing(form), bankroll);
  const list = rows.map((r) => ({ r, l: listing(r), v: judge(listing(r), bankroll) })).filter((x) => x.v)
    .sort((a, b) => ORDER.indexOf(a.v!.call) - ORDER.indexOf(b.v!.call) || b.v!.back - a.v!.back);
  const keep = () => { const id = form.id || `r${Date.now().toString(36)}`; save([...rows.filter((r) => r.id !== id), { ...form, id, name: form.name.trim() || `Tournament ${rows.length + 1}` }]); setForm(BLANK); };
  const field = (k: 'guarantee' | 'entries' | 'buyin' | 'first', label: string, hint: string, riv = true) => (
    <label className="field"><span>{label}</span><span className="input">{riv && <RivMark />}<input inputMode="text" autoComplete="off" value={form[k]} onChange={set(k)} placeholder={hint} /></span></label>
  );
  return (
    <>
      <h1 className="page-title">Is it worth it?</h1>
      <p className="lead">Copy three numbers from the lobby. You want the site covering part of the prize pool, at a price your bankroll can take.</p>
      <form className="lobby" onSubmit={(e) => { e.preventDefault(); if (v) keep(); }}>
        <div className="lobby-fields">
          {field('guarantee', 'Prize (guaranteed)', '5K')}
          {field('entries', 'Entries', '350', false)}
          {field('buyin', 'Buy-in', '5.50')}
          {field('first', '1st prize (optional)', '912')}
          <label className="field field--name"><span>Name (optional)</span><span className="input"><input autoComplete="off" maxLength={60} value={form.name} onChange={set('name')} /></span></label>
        </div>
        <div className={`verdict${v ? ` verdict--${v.call}` : ''}`} aria-live="polite">
          {v ? <>
            <p className="verdict-call">{CALLS[v.call]}</p>
            <p>{v.reason}</p>
            <dl>
              <div><dt>Back per <Rivs n={1} /></dt><dd><Rivs n={round2(v.back)} fixed /></dd></div>
              <div><dt>Good until</dt><dd>{v.goneAt > 0 ? `${whole(v.goneAt)} entries` : 'no guarantee'}</dd></div>
              <div><dt>Of your bankroll</dt><dd>{Number.isFinite(v.share) ? `${(v.share * 100).toFixed(v.share < 0.1 ? 1 : 0)}%` : 'none left'}</dd></div>
              {v.firstX && <div><dt>1st prize</dt><dd className={v.firstX >= 100 ? 'up' : ''}>{Math.round(v.firstX)}x buy-in</dd></div>}
            </dl>
            <button type="submit" className="btn">{form.id ? 'Save changes' : 'Add to compare'}</button>
          </> : <p className="verdict-wait">Fill in the prize, entries and buy-in to get a call.</p>}
        </div>
      </form>

      {list.length > 0 && (
        <Section title="Compare" aside={<button type="button" className="link" onClick={() => save([])}>Clear all</button>}>
          <ul className="compare">
            {list.map(({ r, v: x, l }) => (
              <li key={r.id}>
                <span className={`tag tag--${x!.call}`}>{CALLS[x!.call]}</span>
                <span className="compare-name">{r.name}<small><Rivs n={l.buyin} /> buy-in, {whole(l.entries)} entries{x!.goneAt > l.entries ? `, good until ${whole(x!.goneAt)}` : ''}</small></span>
                <span className="compare-back"><Rivs n={round2(x!.back)} fixed /><small>back per <Rivs n={1} /></small></span>
                <span className="row-actions"><button type="button" className="link" onClick={() => { setForm(r); window.scrollTo(0, 0); }}>Edit</button><button type="button" className="link" onClick={() => save(rows.filter((y) => y.id !== r.id))}>Remove</button></span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="How it decides">
        <ul className="rules">
          <li><b>Back per <Rivs n={1} /></b> is the prize pool divided by entries and buy-in, or what an average player gets back. A normal tournament returns about 0.91, because roughly a tenth of the buy-in is the fee.</li>
          <li><b>Entries keep climbing</b> until registration closes, so check again right before you register.</li>
          <li><b>Too big</b> is any buy-in over {MAX_SHARE * 100}% of your bankroll. At <Rivs n={bankroll} />, {COMFY_SHARE * 100}% is <Rivs n={round2(Math.max(0, bankroll) * COMFY_SHARE)} />.</li>
          <li><b>1st prize</b> turns green at 100x the buy-in, the rule you set yourself in April 2025.</li>
          <li><b>Not for satellites</b>, where you win a seat instead of money.</li>
        </ul>
      </Section>
    </>
  );
}
