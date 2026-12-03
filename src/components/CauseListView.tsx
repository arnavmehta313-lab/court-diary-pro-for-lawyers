import React, { useState } from 'react';
import { Case } from '../types';
import { 
  Printer, 
  Copy, 
  Calendar, 
  Gavel, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  FileText,
  Clock,
  User,
  BookOpen,
  CheckCircle2
} from 'lucide-react';
import { getTodayDDMMYYYY, normalizeDateToDDMMYYYY, parseDDMMYYYY } from '../types';

interface CauseListViewProps {
  cases: Case[];
  userDisplayName: string;
}

export default function CauseListView({ cases, userDisplayName }: CauseListViewProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDDMMYYYY());
  const [copied, setCopied] = useState(false);
  const [printPreview, setPrintPreview] = useState(false);

  // Conversion helpers for date-picker
  const toYYYYMMDD = (dStr: string): string => {
    if (!dStr) return '';
    const parts = dStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return '';
  };

  const toDDMMYYYY = (yyyymmdd: string): string => {
    if (!yyyymmdd) return '';
    const parts = yyyymmdd.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return '';
  };

  // Standard offset function to increment or decrement the day
  const handleOffsetDate = (offset: number) => {
    try {
      const parsed = parseDDMMYYYY(selectedDate);
      if (isNaN(parsed.getTime())) {
        return;
      }
      parsed.setDate(parsed.getDate() + offset);
      const day = String(parsed.getDate()).padStart(2, '0');
      const month = String(parsed.getMonth() + 1).padStart(2, '0');
      const year = parsed.getFullYear();
      setSelectedDate(`${day}-${month}-${year}`);
    } catch {
      // safe fallback
    }
  };

  // Compile cases listed on the selected date
  const listedCases = cases.filter(c => {
    if ((c.status || '').startsWith('Disposed')) return false;
    return normalizeDateToDDMMYYYY(c.nextDate) === selectedDate;
  });

  // Group cases by Court Type & Court Name
  // Group key structure: "Court Type - Court Name" or just "Court Type" if courtName is empty
  const groupedCases: { [groupKey: string]: Case[] } = {};
  listedCases.forEach(c => {
    const key = c.courtName ? `${c.courtType} - ${c.courtName}` : c.courtType;
    if (!groupedCases[key]) {
      groupedCases[key] = [];
    }
    groupedCases[key].push(c);
  });

  const groupKeys = Object.keys(groupedCases).sort();

  // Format cause list as WhatsApp message text
  const generateWhatsAppText = (): string => {
    if (listedCases.length === 0) {
      return `📜 *CAUSE LIST FOR ${selectedDate}* \n\nNo matters scheduled on this date.`;
    }

    let text = `📜 *CAUSE LIST FOR ${selectedDate}*\n`;
    text += `*Office of Adv. ${userDisplayName}*\n`;
    text += `============= • =============\n\n`;

    groupKeys.forEach((groupKey, gIndex) => {
      text += `🏛️ *${groupKey.toUpperCase()}*\n`;
      groupedCases[groupKey].forEach((c, cIndex) => {
        text += `${cIndex + 1}. *${c.caseNumber}/${c.year}* - ${c.title}\n`;
        text += `   • *Stage:* ${c.stage || 'Hearing'}\n`;
        if (c.clients && c.clients.length > 0) {
          const clientNames = c.clients.map(cl => `${cl.name}${cl.mobile ? ` (${cl.mobile})` : ''}`).join(', ');
          text += `   • *Clients:* ${clientNames}\n`;
        }
        if (c.advocateNotes) {
          text += `   • *Notes:* ${c.advocateNotes.trim()}\n`;
        }
        text += `\n`;
      });
      if (gIndex < groupKeys.length - 1) {
        text += `------------- • -------------\n\n`;
      }
    });

    text += `============= • =============\n`;
    text += `_Generated via Court Diary Pro_`;
    return text;
  };

  const handleCopyToClipboard = async () => {
    const textToWrite = generateWhatsAppText();
    try {
      await navigator.clipboard.writeText(textToWrite);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Clipboard copy failed: ", err);
    }
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  if (printPreview) {
    return (
      <div className="space-y-6 bg-surface p-8 rounded-xl border border-slate-200 shadow-md max-w-4xl mx-auto" id="cause-list-print-preview">
        {/* Buttons to print or cancel preview */}
        <div className="flex justify-between items-center bg-slate-50 p-4 rounded-lg border border-slate-100 no-print">
          <div>
            <h3 className="font-extrabold text-xs font-mono uppercase text-slate-500">Legal Cause List Print Compiler</h3>
            <p className="text-[10px] text-slate-400">Perfect fit layout output for physical standard archives and records</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPrintPreview(false)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-250 bg-surface text-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50"
            >
              Exit Preview
            </button>
            <button
              onClick={handleBrowserPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadowcursor-pointer"
            >
              <Printer size={13} />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {/* PRINTABLE DRAFT */}
        <div className="space-y-8 bg-surface text-slate-950 p-6 print-page font-serif" id="printable-draft-area">
          <div className="text-center space-y-1.5 border-b-2 border-double border-ink-900 pb-5">
            <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">
              {userDisplayName.includes('@') ? `OFFICE OF ${userDisplayName.toUpperCase()}` : `OFFICE OF ADVOCATE ${userDisplayName.toUpperCase()}`}
            </h1>
            <p className="text-xs font-sans tracking-wide text-slate-600">
              Court Trial Schedules & Cause Briefing Sheet
            </p>
            <div className="mt-4 inline-block bg-slate-150 bg-slate-100 px-5 py-1.5 text-xs font-mono font-bold tracking-wider uppercase border border-slate-300">
              CAUSE LIST: {selectedDate} ({parseDDMMYYYY(selectedDate).toLocaleDateString('en-US', { weekday: 'long' })})
            </div>
          </div>

          <div className="space-y-8">
            {listedCases.length === 0 ? (
              <p className="text-center py-20 text-sm italic text-slate-400">No matters scheduled on the diary sheet for this date.</p>
            ) : (
              groupKeys.map(groupKey => (
                <div key={groupKey} className="space-y-3">
                  <h3 className="font-sans font-black text-xs border-b border-ink-900 pb-1 uppercase tracking-wide text-slate-900">
                    COURT RULING FORUM: {groupKey.toUpperCase()}
                  </h3>
                  
                  <table className="w-full text-xs text-left border-collapse font-serif">
                    <thead>
                      <tr className="border-b border-ink-900 font-bold text-[11px]">
                        <th className="py-2.5 w-12 text-center">S.No</th>
                        <th className="py-2.5 w-44">Case Number</th>
                        <th className="py-2.5">Parties/Title</th>
                        <th className="py-2.5 w-32">Stage</th>
                        <th className="py-2.5 w-44">Clients Involved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedCases[groupKey].map((c, idx) => (
                        <tr key={c.id} className="border-b border-slate-200 align-top">
                          <td className="py-3 text-center font-mono font-bold">{idx + 1}</td>
                          <td className="py-3 pr-2">
                            <span className="font-mono font-bold bg-slate-100 px-1 py-0.5 rounded text-[10px] uppercase">{c.caseNumber}</span>
                            <div className="text-[10px] text-slate-500 font-sans mt-0.5">Year: {c.year}</div>
                            <div className="text-[10px] text-slate-600 font-sans mt-1 leading-tight">{c.courtName}</div>
                            {c.judgeName && c.judgeName.trim() !== '' && c.judgeName !== 'Not Assigned' && (
                              <div className="text-[9.5px] text-slate-500 font-sans italic mt-0.5">Judge: {c.judgeName}</div>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-bold font-serif text-[13px]">{c.title}</div>
                            {c.advocateNotes && (
                              <div className="mt-1 bg-amber-50/40 p-2 border border-amber-100/50 rounded text-[11px] font-sans text-slate-700 italic">
                                <span className="font-semibold text-slate-900 font-sans not-italic text-[10px] uppercase font-mono block mb-0.5">Brief Notes:</span>
                                {c.advocateNotes}
                              </div>
                            )}
                          </td>
                          <td className="py-3 font-sans font-medium text-slate-800 pr-2">{c.stage || 'Hearing'}</td>
                          <td className="py-3 text-[11.5px] font-sans text-slate-700">
                            {c.clients && c.clients.length > 0 ? (
                              <div className="space-y-1">
                                {c.clients.map(cl => (
                                  <div key={cl.id} className="leading-tight">
                                    <div className="font-semibold text-slate-900">{cl.name}</div>
                                    {cl.mobile && <div className="text-[10px] text-slate-500 font-mono">{cl.mobile}</div>}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">No details linked</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="cause-list-view-root">
      {/* Upper header action bar */}
      <div className="bg-ink-900 text-white rounded-2xl p-5 md:p-6 shadow-xl border border-ink-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="bg-amber-500 p-1.5 rounded-lg text-slate-950">
              <Gavel size={18} className="stroke-[2.5]" />
            </div>
            <h2 className="text-xl font-bold font-sans tracking-tight">Judicial Cause List Compiler</h2>
          </div>
          <p className="text-slate-400 text-xs">
            Review, format and package daily trial schedules for presentation or client dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopyToClipboard}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/20 transition-all cursor-pointer"
            title="Format entire listing with clean emojis for client dispatch"
          >
            {copied ? <Check size={14} className="stroke-[3]" /> : <Copy size={13} />}
            <span>{copied ? 'Copied Brief' : 'Copy for WhatsApp'}</span>
          </button>

          <button
            onClick={() => setPrintPreview(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md shadow-amber-500/10 transition-all cursor-pointer"
          >
            <Printer size={13} />
            <span>Generate PDF / Print</span>
          </button>
        </div>
      </div>

      {/* Date Navigation & Status metrics widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="cause-list-metrics">
        {/* Date navigations */}
        <div className="bg-surface rounded-xl border border-slate-200/80 p-4 shadow-sm flex items-center justify-between gap-3 md:col-span-2">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-slate-400 shrink-0" />
            <span className="font-sans font-bold text-sm text-slate-700 shrink-0">Selected Diary:</span>
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleOffsetDate(-1)}
              className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft size={16} />
            </button>
            
            <input 
              type="date"
              value={toYYYYMMDD(selectedDate)}
              onChange={(e) => {
                const standardDate = toDDMMYYYY(e.target.value);
                if (standardDate) {
                  setSelectedDate(standardDate);
                }
              }}
              className="px-3 py-1.5 font-sans font-bold text-slate-800 text-xs border border-slate-250 bg-slate-50/50 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-inner w-36"
            />

            <button
              onClick={() => handleOffsetDate(1)}
              className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 cursor-pointer"
              title="Next Day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Short Summary Metric */}
        <div className="bg-surface rounded-xl border border-slate-200/80 p-4 shadow-sm flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-slate-400 text-[10px] font-mono uppercase tracking-wider block">Trial Status</span>
            <span className="font-sans font-bold text-slate-800 text-sm">Scheduled Litigations</span>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-800 font-mono font-extrabold text-lg border border-blue-100">
            {listedCases.length}
          </div>
        </div>
      </div>

      {/* Main listings bento box */}
      <div className="bg-surface rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="cause-list-listings-panel">
        <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center flex-wrap gap-2">
          <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-2">
            <BookOpen size={15} className="text-indigo-500" />
            <span>Cause Entries for {selectedDate}</span>
          </h3>
          <span className="text-[10px] font-mono text-slate-400">
            Total groups: {groupKeys.length} forums
          </span>
        </div>

        {listedCases.length === 0 ? (
          <div className="p-12 text-center max-w-md mx-auto space-y-3.5">
            <div className="mx-auto w-10 h-10 rounded-full bg-slate-150 bg-slate-100 flex items-center justify-center text-slate-400">
              <Calendar size={18} />
            </div>
            <div className="space-y-1">
              <h4 className="font-sans font-bold text-slate-800 text-sm">No trials found on this date</h4>
              <p className="text-slate-400 text-xs leading-normal">
                There are no active litigation briefs assigned for trial scheduled on {selectedDate}. Choose another date using the planner.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-5 md:p-6 space-y-8">
            {groupKeys.map(groupKey => (
              <div key={groupKey} className="space-y-3.5">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <div className="w-1.5 h-4 rounded bg-amber-500" />
                  <h4 className="font-sans font-black text-xs text-slate-800 tracking-wider uppercase font-mono">
                    {groupKey}
                  </h4>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {groupedCases[groupKey].map((c, index) => (
                    <div 
                      key={c.id} 
                      className="border border-slate-150 border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="space-y-1 overflow-hidden">
                            <h5 className="font-sans font-extrabold text-sm text-slate-950 tracking-tight truncate leading-snug">
                              {c.title}
                            </h5>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded uppercase">
                                {c.caseNumber}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">/ Year {c.year}</span>
                            </div>
                          </div>
                          
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold font-mono uppercase bg-indigo-50 border border-indigo-100 text-indigo-700">
                            <Clock size={10} />
                            <span>{c.stage || 'Hearing'}</span>
                          </span>
                        </div>

                        {/* Advocate brief notes */}
                        {c.advocateNotes && (
                          <div className="bg-slate-50/80 rounded-lg p-2.5 border border-slate-100 text-xs">
                            <span className="text-[9px] font-mono uppercase font-bold text-slate-500 tracking-wide block mb-1">Defense notes:</span>
                            <p className="text-slate-600 leading-normal font-sans italic">{c.advocateNotes}</p>
                          </div>
                        )}
                      </div>

                      {/* Clients card block */}
                      <div className="pt-3 border-t border-slate-100/85">
                        <span className="text-[9px] font-mono uppercase font-bold text-slate-400 tracking-wider block mb-1.5 flex items-center gap-1">
                          <User size={10} />
                          <span>Linked Litigants:</span>
                        </span>
                        {c.clients && c.clients.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {c.clients.map(cl => (
                              <div key={cl.id} className="bg-slate-50 border border-slate-200/50 rounded-lg px-2 py-1 text-slate-800 flex flex-col leading-tight">
                                <span className="font-sans font-semibold text-[10px]">{cl.name}</span>
                                {cl.mobile && <span className="font-mono text-[9px] text-slate-400 mt-0.5">{cl.mobile}</span>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-350 italic text-[10.5px]">No client information provided.</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
