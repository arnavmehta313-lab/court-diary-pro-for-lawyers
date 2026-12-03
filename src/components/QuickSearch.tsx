import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Briefcase, CornerDownLeft, ArrowRight } from 'lucide-react';
import { Case, normalizeDateToDDMMYYYY } from '../types';

interface QuickSearchProps {
  open: boolean;
  onClose: () => void;
  cases: Case[];
  onSelectCase: (c: Case) => void;
  onNavigate: (tab: string) => void;
}

const PAGES: { id: string; label: string; keywords: string }[] = [
  { id: 'dashboard', label: 'Dashboard', keywords: 'home overview' },
  { id: 'cases', label: 'Cases', keywords: 'all matters list' },
  { id: 'add-case', label: 'Add New Case', keywords: 'new create matter' },
  { id: 'daily-diary', label: 'Daily Diary', keywords: 'today board' },
  { id: 'cause-list', label: 'Cause List', keywords: 'print board' },
  { id: 'calendar', label: 'Calendar Planner', keywords: 'month dates' },
  { id: 'upcoming', label: 'Upcoming Hearings', keywords: 'next week' },
  { id: 'notifications', label: 'Notifications', keywords: 'sms whatsapp email logs' },
  { id: 'reports', label: 'Reports', keywords: 'statistics charts' },
  { id: 'ecourts', label: 'Update dates from eCourts', keywords: 'ecourts cnr sync government site next date refresh' },
  { id: 'backup', label: 'Backup & Export', keywords: 'excel csv restore json desktop reminders' },
  { id: 'settings', label: 'Settings & AI', keywords: 'profile preferences' },
];

function haystack(c: Case): string {
  return [
    c.title, c.caseNumber, String(c.year ?? ''), c.cnrNumber, c.courtName, c.courtType, c.category,
    c.stage, c.status, c.judgeName, c.petitioner, c.respondent, c.nextDate,
    ...(c.clients || []).flatMap((cl) => [cl.name, cl.mobile, cl.email]),
  ].filter(Boolean).join(' ').toLowerCase();
}

/** Ctrl+K command palette: find any case by party, number, CNR, client, court or phone. */
export default function QuickSearch({ open, onClose, cases, onSelectCase, onNavigate }: QuickSearchProps) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const pageHits = PAGES.filter((p) =>
      terms.length > 0 && terms.every((t) => `${p.label} ${p.keywords}`.toLowerCase().includes(t))
    ).map((p) => ({ kind: 'page' as const, page: p }));
    const caseHits = (terms.length === 0 ? cases.slice(0, 8) : cases.filter((c) => {
      const h = haystack(c);
      return terms.every((t) => h.includes(t));
    })).slice(0, 30).map((c) => ({ kind: 'case' as const, c }));
    return [...pageHits, ...caseHits];
  }, [q, cases]);

  useEffect(() => { setActive(0); }, [q]);

  if (!open) return null;

  const choose = (idx: number) => {
    const r = results[idx];
    if (!r) return;
    if (r.kind === 'case') onSelectCase(r.c);
    else onNavigate(r.page.id);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
  };

  return (
    <div className="fixed inset-0 z-[9998] flex items-start justify-center bg-ink-950/60 backdrop-blur-sm pt-[12vh] px-4" onMouseDown={onClose}>
      <div
        id="quick-search-palette"
        className="w-full max-w-2xl rounded-2xl bg-surface shadow-2xl overflow-hidden border border-slate-200"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search party name, case no., CNR, client, mobile, court…"
            className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">Esc</kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto py-2">
          {results.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No matching cases.</p>
          )}
          {results.map((r, i) => (
            <button
              key={r.kind === 'case' ? `c-${r.c.id}` : `p-${r.page.id}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(i)}
              className={`w-full flex items-center gap-3 px-5 py-2.5 text-left cursor-pointer ${i === active ? 'bg-amber-50' : ''}`}
            >
              {r.kind === 'case' ? (
                <>
                  <Briefcase size={16} className="text-slate-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{r.c.title}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {r.c.caseNumber} · {r.c.courtName}
                      {r.c.nextDate ? ` · Next: ${normalizeDateToDDMMYYYY(r.c.nextDate)}` : ''} · {r.c.status}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <ArrowRight size={16} className="text-amber-500 shrink-0" />
                  <p className="flex-1 text-sm font-semibold text-slate-900">Go to {r.page.label}</p>
                </>
              )}
              {i === active && <CornerDownLeft size={14} className="text-slate-400 shrink-0" />}
            </button>
          ))}
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-5 py-2 text-[10px] text-slate-500 flex gap-4">
          <span>↑ ↓ to move</span><span>Enter to open</span><span>Ctrl + K anywhere to search</span>
        </div>
      </div>
    </div>
  );
}
