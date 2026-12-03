import { useMemo, useRef, useState } from 'react';
import { X, RefreshCw, CheckCircle, MinusCircle, AlertTriangle, SkipForward, Loader2, Landmark } from 'lucide-react';
import { Case, isDateBeforeToday, normalizeDateToDDMMYYYY, getTodayDDMMYYYY } from '../types';
import {
  applyEcourtsResult, closeEcourtsWindow, cleanCnr, isValidCnr, lookupOnEcourts, parseEcourtsFields,
} from '../lib/ecourts';
import { isDesktopApp } from '../lib/desktop';

interface Props {
  cases: Case[];
  onlyCaseId?: string;
  onUpdateCase: (c: Case) => Promise<void> | void;
  onClose: () => void;
}

type RowState = { status: 'pending' | 'working' | 'updated' | 'unchanged' | 'notfound' | 'skipped' | 'failed'; text?: string };

const isActive = (c: Case) => !(c.status || 'Active').startsWith('Disposed');

/** Updates next dates from the official eCourts portal, one case at a time. */
export default function EcourtsSyncModal({ cases, onlyCaseId, onUpdateCase, onClose }: Props) {
  const [scope, setScope] = useState<'due' | 'all'>('due');
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const stopRef = useRef(false);
  const today = getTodayDDMMYYYY();

  const withCnr = cases.filter((c) => isActive(c) && isValidCnr(c.cnrNumber));
  const missingCnr = cases.filter((c) => isActive(c) && !isValidCnr(c.cnrNumber)).length;

  const queue = useMemo(() => {
    if (onlyCaseId) return cases.filter((c) => c.id === onlyCaseId);
    if (scope === 'all') return withCnr;
    return withCnr.filter((c) => !c.nextDate || isDateBeforeToday(c.nextDate) || normalizeDateToDDMMYYYY(c.nextDate) === today);
  }, [cases, onlyCaseId, scope, withCnr, today]);

  const setRow = (id: string, r: RowState) => setRows((prev) => ({ ...prev, [id]: r }));

  const start = async () => {
    stopRef.current = false;
    setRunning(true);
    setDone(false);
    setRows(Object.fromEntries(queue.map((c) => [c.id, { status: 'pending' } as RowState])));
    for (let i = 0; i < queue.length; i++) {
      if (stopRef.current) break;
      const c = queue[i];
      if (!isValidCnr(c.cnrNumber)) { setRow(c.id, { status: 'failed', text: 'No valid CNR on this case' }); continue; }
      setRow(c.id, { status: 'working', text: 'Waiting for you to type the CAPTCHA in the eCourts window…' });
      const raw = await lookupOnEcourts(c, { index: i + 1, total: queue.length });
      if (raw.status === 'found') {
        const outcome = applyEcourtsResult(c, parseEcourtsFields(raw.fields));
        if (outcome.kind === 'updated') {
          try {
            await onUpdateCase(outcome.updated);
            setRow(c.id, { status: 'updated', text: outcome.summary });
          } catch (err: any) {
            setRow(c.id, { status: 'failed', text: `Could not save: ${err?.message || err}` });
          }
        } else {
          setRow(c.id, { status: outcome.kind === 'unchanged' ? 'unchanged' : 'failed', text: outcome.summary });
        }
      } else if (raw.status === 'notfound') {
        setRow(c.id, { status: 'notfound', text: raw.message || 'eCourts has no record for this CNR' });
      } else if (raw.status === 'skipped') {
        setRow(c.id, { status: 'skipped', text: 'Skipped' });
      } else if (raw.status === 'cancelled') {
        setRow(c.id, { status: 'skipped', text: 'eCourts window was closed' });
        stopRef.current = true;
      } else if (raw.status === 'unsupported') {
        setRow(c.id, { status: 'skipped', text: raw.message });
        stopRef.current = true;
      } else {
        setRow(c.id, { status: 'failed', text: raw.message || 'Lookup failed' });
      }
    }
    closeEcourtsWindow();
    setRunning(false);
    setDone(true);
  };

  const stop = () => {
    stopRef.current = true;
    closeEcourtsWindow();
  };

  const counts = Object.values(rows).reduce<Record<string, number>>((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {});

  const icon = (s: RowState['status']) => {
    switch (s) {
      case 'working': return <Loader2 size={15} className="animate-spin text-amber-500" />;
      case 'updated': return <CheckCircle size={15} className="text-emerald-600" />;
      case 'unchanged': return <MinusCircle size={15} className="text-slate-400" />;
      case 'skipped': return <SkipForward size={15} className="text-slate-400" />;
      case 'notfound': case 'failed': return <AlertTriangle size={15} className="text-rose-500" />;
      default: return <span className="h-2 w-2 rounded-full bg-slate-300 inline-block" />;
    }
  };

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/60 p-4" onMouseDown={() => !running && onClose()}>
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 bg-surface" onMouseDown={(e) => e.stopPropagation()} id="ecourts-sync-modal">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <p className="micro-label flex items-center gap-1.5"><Landmark size={12} /> Official eCourts portal</p>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900">
              {onlyCaseId ? 'Update this case from eCourts' : 'Update next dates from eCourts'}
            </h2>
          </div>
          <button onClick={() => (running ? stop() : onClose())} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer" title={running ? 'Stop' : 'Close'}>
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-4 space-y-3 border-b border-slate-200">
          <p className="text-[13px] leading-relaxed text-slate-600">
            An eCourts window opens with the CNR already filled in. <b className="text-slate-900">You only type the CAPTCHA and press Enter</b> —
            eCourts requires this for every search. Court Diary then reads the next date and stage and saves them, moving the old date to history.
          </p>
          {!isDesktopApp && (
            <p className="text-[12px] rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2">
              Automatic reading works in the Windows app. Here, eCourts opens in a new tab with the CNR copied.
            </p>
          )}
          {!onlyCaseId && !running && !done && (
            <div className="flex flex-wrap items-center gap-4 text-[13px] text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={scope === 'due'} onChange={() => setScope('due')} className="accent-amber-500" />
                Dates that are today or have passed
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={scope === 'all'} onChange={() => setScope('all')} className="accent-amber-500" />
                All active cases
              </label>
            </div>
          )}
          {!onlyCaseId && missingCnr > 0 && (
            <p className="text-[12px] text-slate-500">{missingCnr} active case{missingCnr === 1 ? ' has' : 's have'} no CNR and {missingCnr === 1 ? 'is' : 'are'} not included. Add the CNR in the case to include {missingCnr === 1 ? 'it' : 'them'}.</p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2">
          {queue.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-slate-500">
              {withCnr.length === 0 ? 'No active case has a CNR yet. Open a case and add its 16-character CNR first.' : 'Nothing is due. Choose "All active cases" to check everything.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {queue.map((c, i) => {
                const r = rows[c.id];
                return (
                  <li key={c.id} className="flex items-start gap-3 px-3 py-3">
                    <span className="mt-0.5 w-5 flex justify-center">{r ? icon(r.status) : <span className="text-[11px] text-slate-400 tabular-nums">{i + 1}</span>}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-slate-900">{c.title}</p>
                      <p className="truncate text-[11px] text-slate-500 font-mono">{cleanCnr(c.cnrNumber)} · next {normalizeDateToDDMMYYYY(c.nextDate) || '—'}</p>
                      {r?.text && <p className={`mt-0.5 text-[12px] ${r.status === 'updated' ? 'text-emerald-700' : r.status === 'notfound' || r.status === 'failed' ? 'text-rose-700' : 'text-slate-600'}`}>{r.text}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
          <p className="text-[12px] text-slate-500">
            {done
              ? `${counts.updated || 0} updated · ${counts.unchanged || 0} unchanged · ${(counts.notfound || 0) + (counts.failed || 0)} need attention`
              : `${queue.length} case${queue.length === 1 ? '' : 's'} to check`}
          </p>
          <div className="flex gap-2">
            {running ? (
              <button onClick={stop} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer">Stop</button>
            ) : (
              <>
                <button onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer">{done ? 'Close' : 'Cancel'}</button>
                <button onClick={start} disabled={queue.length === 0} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-[#5C9E7B] px-4 py-2 text-xs font-bold disabled:opacity-40 cursor-pointer" id="ecourts-sync-start">
                  <RefreshCw size={13} /> {done ? 'Run again' : 'Start'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
