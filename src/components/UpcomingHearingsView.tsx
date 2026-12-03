import { useState, useMemo } from 'react';
import { 
  Calendar, 
  ChevronRight, 
  Briefcase, 
  Search, 
  Eye, 
  ArrowUpRight,
  ShieldCheck,
  Building2,
  Clock,
  ArrowRight,
  Check
} from 'lucide-react';
import { Case, getTodayDDMMYYYY, normalizeDateToDDMMYYYY, parseDDMMYYYY, isDateBeforeToday } from '../types';
import InlineDateEdit from './InlineDateEdit';
import InlineJudgeEdit from './InlineJudgeEdit';
import InlineCourtEdit from './InlineCourtEdit';
import InlineStatusEdit from './InlineStatusEdit';
import InlineCourtNameEdit from './InlineCourtNameEdit';

interface UpcomingHearingsViewProps {
  cases: Case[];
  onSelectCase: (c: Case) => void;
  onUpdateCase: (updatedCase: Case) => void;
}

export default function UpcomingHearingsView({ cases, onSelectCase, onUpdateCase }: UpcomingHearingsViewProps) {
  const TODAY = getTodayDDMMYYYY();

  // Filters for Horizon views
  const [horizonFilter, setHorizonFilter] = useState<'7days' | '30days' | 'all'>('7days');
  const [searchTerm, setSearchTerm] = useState('');

  // 1. Calculate boundaries in DD-MM-YYYY format
  const getHorizonDate = (days: number): string => {
    const todayObj = parseDDMMYYYY(TODAY) || new Date();
    const d = new Date(todayObj.getTime());
    d.setDate(d.getDate() + days);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${dd}-${mm}-${yyyy}`;
  };

  const limitDateStr = useMemo(() => {
    if (horizonFilter === '7days') return getHorizonDate(7);
    if (horizonFilter === '30days') return getHorizonDate(30);
    return '31-12-2030'; // distant future
  }, [horizonFilter]);

  // 2. Filter active cases in horizon
  const upcomingCases = useMemo(() => {
    const limitObj = parseDDMMYYYY(limitDateStr);

    return cases.filter(c => {
      if ((c.status || '').startsWith('Disposed')) return false;
      const normalizedNext = normalizeDateToDDMMYYYY(c.nextDate);
      if (!normalizedNext) return false;
      
      const nextObj = parseDDMMYYYY(normalizedNext);
      if (!nextObj) return false;

      const isPast = isDateBeforeToday(normalizedNext);
      const isWithinHorizon = !isPast && (!limitObj || nextObj.getTime() <= limitObj.getTime());

      const matchSearch = searchTerm === '' || 
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.courtName.toLowerCase().includes(searchTerm.toLowerCase());
      
      return isWithinHorizon && matchSearch;
    }).sort((a, b) => {
      const dateA = parseDDMMYYYY(normalizeDateToDDMMYYYY(a.nextDate));
      const dateB = parseDDMMYYYY(normalizeDateToDDMMYYYY(b.nextDate));
      if (!dateA && !dateB) return 0;
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dateA.getTime() - dateB.getTime();
    });
  }, [cases, limitDateStr, searchTerm]);

  // Grouped cases by nextDate
  const groupedUpcoming = useMemo(() => {
    return upcomingCases.reduce((groups, item) => {
      const date = normalizeDateToDDMMYYYY(item.nextDate) || 'Not Scheduled';
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(item);
      return groups;
    }, {} as Record<string, Case[]>);
  }, [upcomingCases]);

  const daysLabel = (dateStr: string) => {
    const norm = normalizeDateToDDMMYYYY(dateStr);
    if (norm === TODAY) return 'Listed Today';
    if (norm === getHorizonDate(1)) return 'Tomorrow';
    
    // Parse to weekday
    const d = parseDDMMYYYY(norm);
    if (!d) return 'Not Scheduled';
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6" id="upcoming-hearings-root">
      {/* Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight">
            Upcoming Trial Hearings
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Stay ahead of your scheduled litigation schedule calendar docket ({upcomingCases.length} matters found)
          </p>
        </div>
      </div>

      {/* Control Strip */}
      <div className="bg-surface rounded-xl border border-slate-100 shadow-sm p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Term filter buttons */}
        <div className="flex bg-slate-100 p-1 rounded-lg self-start">
          {[
            { id: '7days', label: 'Next 7 Days' },
            { id: '30days', label: 'Next 30 Days' },
            { id: 'all', label: 'Extended Horizon' }
          ].map(tab => (
            <button
              key={tab.id}
              id={`upcoming-tab-${tab.id}`}
              onClick={() => setHorizonFilter(tab.id as any)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                horizonFilter === tab.id 
                  ? 'bg-surface text-slate-900 shadow-sm font-bold' 
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
            <Search size={14} className="stroke-[2.5]" />
          </span>
          <input
            type="text"
            id="upcoming-local-search"
            placeholder="Search upcoming matches..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Grouped Chronological List */}
      <div className="space-y-6" id="upcoming-grouped-container">
        {Object.keys(groupedUpcoming).length === 0 ? (
          <div className="bg-surface p-12 text-center rounded-xl border border-slate-100 text-slate-400">
            <Calendar size={44} className="text-slate-200 mx-auto mb-2" />
            <p className="font-semibold text-slate-700 text-sm">No upcoming scheduled matters</p>
            <p className="text-xs text-slate-400 leading-normal mt-0.5">There are no upcoming active cases found within the selected horizon.</p>
          </div>
        ) : (
          Object.keys(groupedUpcoming).map(date => {
            const casesAtDate = groupedUpcoming[date];
            return (
              <div key={date} className="space-y-2.5">
                {/* Date Header Badge */}
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-extrabold bg-ink-900 text-amber-400 px-2.5 py-1 rounded inline-block shadow-sm">
                    {date}
                  </span>
                  <span className="text-xs font-bold text-slate-700 font-sans">
                    {daysLabel(date)}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ({casesAtDate.length} matche{casesAtDate.length > 1 ? 's' : ''})
                  </span>
                </div>

                {/* Grid of cases listed on this day */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {casesAtDate.map(c => (
                  <div 
                    key={c.id}
                    onClick={() => onSelectCase(c)}
                    className="bg-surface hover:bg-amber-50/10 p-4 rounded-xl border border-slate-150 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-amber-200/50 transition-all cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] bg-slate-100 font-bold uppercase text-slate-600 mb-1 border border-slate-200/50">
                            {c.category}
                          </span>
                          <h4 
                            onClick={(e) => { e.stopPropagation(); onSelectCase(c); }}
                            className="font-sans font-bold text-slate-900 text-xs tracking-tight group-hover:text-amber-600 cursor-pointer line-clamp-1"
                          >
                            {c.title}
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono font-bold bg-amber-500/10 text-amber-800 px-1.5 py-0.5 rounded border border-amber-300/20 shrink-0">
                          {c.stage}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 font-mono flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-700">{c.caseNumber}</span> • 
                        <div onClick={(e) => e.stopPropagation()}>
                          <InlineCourtNameEdit
                            initialCourtName={c.courtName}
                            onSave={async (newName) => {
                              onUpdateCase({
                                ...c,
                                courtName: newName
                              });
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-1" onClick={(e) => e.stopPropagation()}>
                        <InlineCourtEdit
                          initialCourt={c.courtType}
                          onSave={async (newCourt) => {
                            onUpdateCase({
                              ...c,
                              courtType: newCourt
                            });
                          }}
                        />
                        <span className="text-slate-300 font-semibold">•</span>
                        <InlineStatusEdit
                          initialStatus={c.status}
                          onSave={async (newStatus) => {
                            onUpdateCase({
                              ...c,
                              status: newStatus
                            });
                          }}
                        />
                      </div>

                      <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                        <InlineJudgeEdit
                          initialJudgeName={c.judgeName}
                          onSave={async (newName) => {
                            onUpdateCase({
                              ...c,
                              judgeName: newName
                            });
                          }}
                        />
                      </div>

                      <div className="text-[11px] text-slate-650 bg-slate-50 p-2 rounded italic text-slate-500 leading-relaxed max-w-full truncate" title={c.remarks}>
                        <span className="font-semibold text-slate-700 not-italic">Remarks:</span> {c.remarks || 'None'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="max-w-[200px] break-words">
                        <span className="text-[9px] font-mono text-slate-400 uppercase block leading-none mb-1">Client Profiles</span>
                        {c.clients && c.clients.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 font-sans font-bold text-slate-700 text-[11px] leading-tight">
                            {c.clients.slice(0, 2).map((client, idx) => (
                              <span key={client.id || idx} className="whitespace-normal break-words inline text-slate-800">
                                {client.name}{idx < Math.min(2, c.clients.length) - 1 ? ',' : ''}
                              </span>
                            ))}
                            {c.clients.length > 2 && (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1 rounded border border-amber-200/40 shrink-0">
                                +{c.clients.length - 2} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic font-mono text-[10px]">No Client</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <InlineDateEdit 
                          initialDate={c.nextDate} 
                          onSave={async (newDateStr) => {
                            onUpdateCase({
                              ...c,
                              previousDate: c.nextDate || '',
                              nextDate: newDateStr
                            });
                          }}
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCase(c);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:text-amber-700 group-hover:translate-x-0.5 transition-transform"
                        >
                          <span>Dossier</span>
                          <ArrowRight size={11} className="stroke-[2.5]" />
                        </button>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            </div>
          )})
        )}
      </div>
    </div>
  );
}
