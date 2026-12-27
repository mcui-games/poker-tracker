import { useEffect, useMemo, useState } from 'react';
import { Shell } from './components/Shell';
import { applyChanges, loadTracker, NO_CHANGES, prune, readChanges, writeChanges, type Changes } from './lib/data';
import { inRun, round2, summarize } from './lib/derived';
import { usePage } from './lib/router';
import type { Tracker } from './lib/types';
import { LobbyPage } from './pages/LobbyPage';
import { LogPage } from './pages/LogPage';
import { StatsPage } from './pages/StatsPage';
import { TablePage } from './pages/TablePage';

export function App() {
  const page = usePage();
  const [published, setPublished] = useState<Tracker | null>(null);
  const [changes, setLocal] = useState<Changes>(NO_CHANGES);
  const [stored, setStored] = useState(true);
  const [error, setError] = useState('');
  const setChanges = (c: Changes) => { setLocal(c); setStored(writeChanges(c)); };

  useEffect(() => {
    loadTracker().then((t) => { const c = prune(readChanges(), t); setLocal(c); writeChanges(c); setPublished(t); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  const t = useMemo(() => published && applyChanges(published, changes), [published, changes]);

  let body;
  if (error) body = <p className="error" role="alert">The tracker data didn't load. {error} Reload to try again.</p>;
  else if (!t) body = <p className="nudge" role="status">Loading…</p>;
  else {
    const run = t.runs[t.runs.length - 1];
    if (page === 'log') body = <LogPage t={t} changes={changes} setChanges={(c) => setChanges(prune(c, published!))} />;
    else if (page === 'lobby') body = <LobbyPage bankroll={round2((run.bankroll ?? 0) + summarize(inRun(t, run)).net)} />;
    else if (page === 'stats') body = <StatsPage t={t} />;
    else body = <TablePage t={t} />;
  }
  return <Shell page={page}>{!stored && <p className="error" role="alert">This browser isn't saving changes. Export before you close the page.</p>}{body}</Shell>;
}
