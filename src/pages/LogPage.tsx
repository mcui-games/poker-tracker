import { useEffect, useMemo, useRef, useState } from 'react';
import { RivMark, Rivs, Section } from '../components/ui';
import { countChanges, serialize, type Changes } from '../lib/data';
import { byMonth, net } from '../lib/derived';
import { dayShort, month, ordinal, today } from '../lib/format';
import { href } from '../lib/router';
import { KINDS, type Kind, type Tournament, type Tracker } from '../lib/types';

type Filter = 'all' | 'cash' | 'notes';
const FILTERS: [Filter, string][] = [['all', 'All'], ['cash', 'Cashes'], ['notes', 'With notes']];
const query = () => new URLSearchParams(window.location.hash.split('?')[1] ?? '');

function Editor({ start, onSave, onCancel, onDelete }: { start?: Tournament; onSave: (t: Tournament) => void; onCancel: () => void; onDelete?: () => void }) {
  const [f, setF] = useState({
    date: start?.date ?? today(), buyin: start ? String(start.buyin) : '', prize: start ? String(start.prize) : '', name: start?.name ?? '',
    kind: (start?.kind ?? '') as Kind | '', place: start?.place ? String(start.place) : '', level: start?.level ?? '', notes: start?.notes ?? '',
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = () => {
    const buyin = Number(f.buyin), prize = Number(f.prize || 0), place = Number(f.place);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return setError('Pick a date.');
    if (!f.buyin.trim() || !(buyin >= 0)) return setError('Enter the buy-in as a number, like 5.50.');
    if (!(prize >= 0)) return setError('Enter the prize as a number, or leave it empty if you busted.');
    if (f.place && !(Number.isInteger(place) && place > 0)) return setError('Enter your place as a whole number, like 22.');
    const t: Tournament = { id: start?.id ?? `n-${Date.now().toString(36)}`, date: f.date, buyin, prize };
    if (f.name.trim()) t.name = f.name.trim();
    if (f.kind) t.kind = f.kind;
    if (place) t.place = place;
    if (f.level.trim()) t.level = f.level.trim();
    if (f.notes.trim()) t.notes = f.notes.trim();
    onSave(t);
  };
  return (
    <form className="editor" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label className="field"><span>Date</span><span className="input"><input type="date" value={f.date} onChange={set('date')} /></span></label>
      <label className="field"><span>Buy-in</span><span className="input"><RivMark /><input inputMode="decimal" autoComplete="off" value={f.buyin} onChange={set('buyin')} autoFocus /></span></label>
      <label className="field"><span>Prize won</span><span className="input"><RivMark /><input inputMode="decimal" autoComplete="off" value={f.prize} onChange={set('prize')} placeholder="0" /></span></label>
      <label className="field"><span>Place</span><span className="input"><input inputMode="numeric" autoComplete="off" value={f.place} onChange={set('place')} /></span></label>
      <label className="field field--2"><span>Tournament</span><span className="input"><input maxLength={80} autoComplete="off" value={f.name} onChange={set('name')} /></span></label>
      <label className="field"><span>Type</span><span className="input"><select value={f.kind} onChange={set('kind')}><option value="">Not set</option>{KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></span></label>
      <label className="field"><span>Level joined</span><span className="input"><input maxLength={20} autoComplete="off" value={f.level} onChange={set('level')} placeholder="7/28" /></span></label>
      <label className="field field--all"><span>Notes</span><span className="input"><textarea rows={3} maxLength={2000} value={f.notes} onChange={set('notes')} /></span></label>
      <p className="hint">Published notes are public, so keep your screen name out of them.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="editor-actions">
        <button className="btn" type="submit">{start ? 'Save changes' : 'Add tournament'}</button>
        <button className="link" type="button" onClick={onCancel}>Cancel</button>
        {onDelete && <button className="link link--down" type="button" onClick={onDelete}>Delete</button>}
      </div>
    </form>
  );
}

/** Notes stay out of sight until you point at, tap or press Enter on the button. */
function Note({ id, text }: { id: string; text: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const mouse = useRef(false);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <span className="note" ref={box}
      onPointerEnter={(e) => { mouse.current = e.pointerType === 'mouse'; if (mouse.current) setOpen(true); }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') { mouse.current = false; setOpen(false); } }}>
      <button type="button" className="note-btn" aria-expanded={open} aria-controls={`note-${id}`} onClick={() => setOpen(mouse.current || !open)}>Note</button>
      <span className="note-pop" id={`note-${id}`} hidden={!open}><span>{text}</span></span>
    </span>
  );
}

export function LogPage({ t, changes, setChanges }: { t: Tracker; changes: Changes; setChanges: (c: Changes) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [edit, setEdit] = useState<string | null>(() => (query().has('new') ? 'new' : null));
  const [lit] = useState(() => query().get('t'));
  const shown = useMemo(() => t.tournaments.filter((x) => (filter === 'cash' ? x.prize > 0 : filter === 'notes' ? x.notes : true)), [t, filter]);
  const pending = countChanges(changes);
  useEffect(() => { if (lit) document.getElementById(lit)?.scrollIntoView({ block: 'center' }); }, [lit]);
  useEffect(() => {
    const on = () => { if (query().has('new')) setEdit('new'); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);

  const close = () => { setEdit(null); if (query().has('new')) window.history.replaceState(null, '', href('log')); };
  const save = (x: Tournament) => { setChanges({ ...changes, saved: { ...changes.saved, [x.id]: x } }); close(); };
  const remove = (id: string) => { const saved = { ...changes.saved }; delete saved[id]; setChanges({ saved, removed: [...changes.removed.filter((r) => r !== id), id] }); close(); };
  const download = () => {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([serialize({ ...t, updated: today() })], { type: 'application/json' }));
    a.href = url; a.download = 'tracker.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <div className="title-row"><h1 className="page-title">Log</h1>{edit !== 'new' && <button className="btn" type="button" onClick={() => setEdit('new')}>Add tournament</button>}</div>
      {edit === 'new' && <Editor onSave={save} onCancel={close} />}
      {pending > 0 && (
        <div className="pending" role="status">
          <p><b>{pending} {pending === 1 ? 'change' : 'changes'} saved in this browser only.</b> Export the file and publish it to put {pending === 1 ? 'it' : 'them'} on the site.</p>
          <button className="btn" type="button" onClick={download}>Export tracker.json</button>
          <button className="link" type="button" onClick={() => { if (window.confirm(`Discard ${pending} unpublished ${pending === 1 ? 'change' : 'changes'}?`)) setChanges({ saved: {}, removed: [] }); }}>Discard</button>
        </div>
      )}
      <div className="filters" role="group" aria-label="Show">
        {FILTERS.map(([k, n]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{n}</button>)}
      </div>
      {shown.length === 0 && <p className="nudge">Nothing here yet.</p>}
      {byMonth(shown).reverse().map((g) => (
        <Section key={g.key} title={month(g.key)} aside={<>{g.s.played} played, {g.s.cashed} cashed, <Rivs n={g.s.net} signed fixed /></>}>
          <ul className="log">
            {[...g.list].reverse().map((x) => edit === x.id
              ? <li key={x.id} className="log-edit"><Editor start={x} onSave={save} onCancel={close} onDelete={() => remove(x.id)} /></li>
              : (
                <li key={x.id} id={x.id} className={`${x.prize > 0 ? 'log--cash' : ''}${lit === x.id ? ' log--lit' : ''}`}>
                  <span className="log-date">{dayShort(x.date)}</span>
                  <span className="log-buyin"><Rivs n={x.buyin} fixed /><small>buy-in</small></span>
                  <span className="log-prize">{x.prize > 0 ? <><Rivs n={x.prize} fixed /><small>won</small></> : <span className="muted">no cash</span>}</span>
                  <span className="log-net"><Rivs n={net(x)} signed fixed /></span>
                  <span className="log-more">{[x.name, KINDS.find(([k]) => k === x.kind)?.[1], x.place && `${ordinal(x.place)} place`, x.level && `joined at level ${x.level}`].filter(Boolean).join(', ')}{x.notes && <Note id={x.id} text={x.notes} />}</span>
                  <button type="button" className="link" onClick={() => setEdit(x.id)} aria-label={`Edit ${dayShort(x.date)} tournament`}>Edit</button>
                </li>
              ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
