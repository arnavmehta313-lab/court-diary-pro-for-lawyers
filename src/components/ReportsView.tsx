import { useState, useMemo } from 'react';
import { 
  FileText, 
  Printer, 
  FileDown, 
  Calendar, 
  User, 
  Briefcase, 
  BarChart4, 
  Scale, 
  Clock,
  ArrowRight,
  TrendingUp,
  History
} from 'lucide-react';
import { Case, normalizeDateToDDMMYYYY } from '../types';
import CauseListPrintPreview from './CauseListPrintPreview';

interface ReportsViewProps {
  cases: Case[];
  onSelectCase: (c: Case) => void;
  userDisplayName: string;
}

export default function ReportsView({ cases, onSelectCase, userDisplayName }: ReportsViewProps) {
  const getTodayYYYYMMDD = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const TODAY = getTodayYYYYMMDD();

  // State
  const [selectedReportType, setSelectedReportType] = useState<'cause-list' | 'case-history' | 'client-summary'>('cause-list');
  const [printPreviewMode, setPrintPreviewMode] = useState(false);
  
  // Cause List Report Controls
  const [causeListDate, setCauseListDate] = useState(TODAY);

  // Case History Controls
  const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id || '');

  // Client Summary Controls
  // Get all unique clients list
  const uniqueClients = useMemo(() => {
    const clientsMap: Record<string, string> = {};
    cases.forEach(c => {
      c.clients.forEach(cl => {
        clientsMap[cl.name] = cl.id;
      });
    });
    return Object.entries(clientsMap).map(([name, id]) => ({ name, id }));
  }, [cases]);

  const [selectedClientName, setSelectedClientName] = useState(uniqueClients[0]?.name || '');

  // Print execution
  const handlePrint = () => {
    window.print();
  };

  // 1. Compile Cause List Report Data
  const causeListMatters = useMemo(() => {
    if (!causeListDate) return [];
    const parts = causeListDate.split('-');
    if (parts.length !== 3) return [];
    const formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    return cases.filter(c => {
      const caseDate = c.nextDate || (c as any).hearingDate;
      if (!caseDate) return false;
      return normalizeDateToDDMMYYYY(caseDate) === formattedDate;
    });
  }, [cases, causeListDate]);

  // 2. Compile Case History Report Data
  const selectedCaseItem = useMemo(() => {
    return cases.find(c => c.id === selectedCaseId) || null;
  }, [cases, selectedCaseId]);

  // 3. Compile Client Summary Report Data
  const clientMatters = useMemo(() => {
    return cases.filter(c => c.clients.some(cl => cl.name === selectedClientName));
  }, [cases, selectedClientName]);

  if (printPreviewMode && selectedReportType === 'cause-list') {
    const parts = causeListDate.split('-');
    const formattedDDMMYYYY = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : causeListDate;
    return (
      <CauseListPrintPreview
        userDisplayName={userDisplayName}
        selectedDate={formattedDDMMYYYY}
        cases={causeListMatters}
        onClose={() => setPrintPreviewMode(false)}
      />
    );
  }

  return (
    <div className="space-y-6" id="reports-view-root">
      {/* Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight">
            Judicial Reports Module
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Export pristine legal summaries, cause lists, and client compliance directories
          </p>
        </div>
      </div>

      {/* Report Categories grid selector */}
      <div className="grid gap-4.5 sm:grid-cols-3">
        {[
          { 
            id: 'cause-list', 
            title: 'Daily Cause List', 
            desc: 'Court-wise listings of dockets scheduled on single calendar days.', 
            icon: Calendar,
            color: 'border-amber-300 bg-amber-500/10 text-amber-700'
          },
          { 
            id: 'case-history', 
            title: 'Case History Dossier', 
            desc: 'Chronological date trails and stages progression summary of selected files.', 
            icon: History,
            color: 'border-blue-300 bg-blue-500/10 text-blue-700'
          },
          { 
            id: 'client-summary', 
            title: 'Client Cumulative Report', 
            desc: 'Consolidated litigation summaries linked to specific client entities.', 
            icon: User,
            color: 'border-emerald-300 bg-emerald-500/10 text-emerald-700'
          }
        ].map(cat => {
          const Icon = cat.icon;
          const isActive = selectedReportType === cat.id;
          return (
            <div
              key={cat.id}
              onClick={() => setSelectedReportType(cat.id as any)}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                isActive
                  ? `ring-2 ring-ink-900 bg-surface border-transparent`
                  : 'bg-surface border-slate-200 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`p-2 rounded-lg ${cat.color}`}>
                  <Icon size={18} />
                </span>
                <h3 className="font-sans font-bold text-slate-900 text-sm leading-none">{cat.title}</h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">{cat.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Interactive Controls & Print preview section */}
      <div className="bg-surface rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
        
        {/* REPORT OPTION CONTROLS BAR */}
        <div className="flex flex-col sm:flex-row items-end gap-4 p-4 bg-slate-50 border rounded-xl">
          
          {/* Controls: Cause List */}
          {selectedReportType === 'cause-list' && (
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">Select Cause List Date</label>
              <div className="flex items-center gap-2 max-w-sm">
                <input
                  type="date"
                  value={causeListDate}
                  onChange={(e) => setCauseListDate(e.target.value)}
                  className="w-full p-1.5 text-xs bg-surface border rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Controls: Case History */}
          {selectedReportType === 'case-history' && (
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">Select Litigation Case</label>
              <select
                value={selectedCaseId}
                onChange={(e) => setSelectedCaseId(e.target.value)}
                className="w-full max-w-lg p-1.5 text-xs bg-surface border rounded-lg outline-none focus:ring-1"
              >
                {cases.map(c => (
                  <option key={c.id} value={c.id}>{c.caseNumber} - {c.title}</option>
                ))}
              </select>
            </div>
          )}

          {/* Controls: Client Summary */}
          {selectedReportType === 'client-summary' && (
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">Select Client entity</label>
              <select
                value={selectedClientName}
                onChange={(e) => setSelectedClientName(e.target.value)}
                className="w-full max-w-md p-1.5 text-xs bg-surface border rounded-lg outline-none focus:ring-1"
              >
                {uniqueClients.length === 0 ? (
                  <option>No clients registered</option>
                ) : (
                  uniqueClients.map(cl => (
                    <option key={cl.id} value={cl.name}>{cl.name}</option>
                  ))
                )}
              </select>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => {
                if (selectedReportType === 'cause-list') {
                  setPrintPreviewMode(true);
                } else {
                  handlePrint();
                }
              }}
              id="report-print-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 text-white hover:bg-ink-800 text-xs font-bold py-2 px-4 transition-all"
            >
              <Printer size={13} />
              <span>Print Preview</span>
            </button>
            <button
              onClick={() => {
                try {
                  alert('Simulated Excel Spreadsheet compiled and downloaded!');
                } catch (e) {
                  console.warn('Alert blocked in iframe environment:', e);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface text-slate-705 text-xs font-semibold py-2 px-3 hover:bg-slate-50"
            >
              <FileDown size={13} />
              <span>Excel Export</span>
            </button>
          </div>
        </div>

        {/* PRINT INTERFACE CONTAINER LAYOUT (The actual Preview card) */}
        <div className="p-8 border border-slate-200 rounded-xl bg-surface max-w-3xl mx-auto font-serif text-slate-950 min-h-[400px]" id="printable-report-area">
          
          {/* Header standard logo */}
          <div className="text-center pb-5 border-b-2 border-double border-ink-900 mb-6 space-y-1">
            <h1 className="text-xl font-bold uppercase tracking-wide">
              {userDisplayName.includes('@') ? `OFFICE OF ${userDisplayName.toUpperCase()}` : `OFFICE OF ADVOCATE ${userDisplayName.toUpperCase()}`}
            </h1>
            <p className="text-[11px] font-sans text-slate-500 uppercase tracking-wider">
              cause list summaries • historical diaries • client directories
            </p>
            <p className="text-[10px] text-slate-400 font-sans">Chamber 405, Court Chambers, Fort, Mumbai 400001</p>
          </div>

          {/* ================= REPORT TYPE 1: Cause List Preview ================= */}
          {selectedReportType === 'cause-list' && (
            <div className="space-y-4 font-serif">
              <div className="text-center font-sans tracking-tight mb-4 bg-slate-50 py-2 border rounded">
                <span className="text-xs font-bold text-slate-700 uppercase">Cause List Directory For Date: </span>
                <span className="text-xs font-bold font-mono text-amber-600 ml-1">{causeListDate}</span>
              </div>

              {causeListMatters.length === 0 ? (
                <div className="py-12 text-center text-xs italic text-slate-400">
                  No cases scheduled for hearing on {causeListDate}.
                </div>
              ) : (
                <div className="space-y-4">
                  <table className="w-full text-xs text-left border-collapse font-serif">
                    <thead>
                      <tr className="border-b border-ink-900 font-bold text-[11px]">
                        <th className="py-1 w-10 text-center">S.No</th>
                        <th className="py-1 w-32">Case Code</th>
                        <th className="py-1">Parties & Client</th>
                        <th className="py-1 w-28">Stage</th>
                        <th className="py-1">Court Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 align-top">
                      {causeListMatters.map((mat, i) => (
                        <tr key={mat.id}>
                          <td className="py-2 text-center font-mono">{i+1}</td>
                          <td className="py-2 font-mono font-semibold">
                            {mat.caseNumber}
                            <span className="block text-[9px] text-slate-400 font-sans">{mat.courtName}</span>
                          </td>
                          <td className="py-2">
                            <span className="font-bold">{mat.title}</span>
                            <span className="block text-[9px] text-slate-400 font-sans">Client: {mat.clients[0]?.name}</span>
                          </td>
                          <td className="py-2 font-sans font-bold text-[10px] uppercase text-indigo-700">{mat.stage}</td>
                          <td className="py-2 text-[10px] text-slate-650 italic leading-relaxed">{mat.remarks || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= REPORT TYPE 2: Case history dossier ================= */}
          {selectedReportType === 'case-history' && (
            <div className="space-y-4 font-serif">
              {selectedCaseItem ? (
                <div className="space-y-6">
                  {/* Title card block */}
                  <div className="p-4 bg-slate-50 rounded border border-slate-200 font-sans space-y-2">
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono font-bold">{selectedCaseItem.caseNumber}</span>
                    <h3 className="font-sans font-extrabold text-sm text-slate-900 mt-1">{selectedCaseItem.title}</h3>
                    
                    <div className="grid gap-2 grid-cols-2 text-[11px] text-slate-500 pt-1.5 border-t border-slate-200/60 font-mono">
                      <p>Court: <span className="font-sans font-semibold text-slate-700">{selectedCaseItem.courtName} ({selectedCaseItem.courtType})</span></p>
                      <p>Category: <span className="font-sans font-semibold text-slate-700">{selectedCaseItem.category}</span></p>
                      <p>Primary Client: <span className="font-sans font-semibold text-slate-700">{selectedCaseItem.clients[0]?.name || 'N/A'}</span></p>
                      <p>Current Status: <span className="font-sans font-semibold text-slate-750">{selectedCaseItem.status}</span></p>
                    </div>
                  </div>

                  {/* progression list trail */}
                  <div className="space-y-3">
                    <h4 className="font-sans font-extrabold text-xs uppercase tracking-wider border-b pb-1">Hearing Date Trail Progression</h4>

                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b font-sans font-bold text-[10px] text-slate-400 uppercase tracking-wider">
                          <th className="py-1">Previous Listed</th>
                          <th className="py-1">Stage At Sitting</th>
                          <th className="py-1">Next Listed Transition</th>
                          <th className="py-1">Outcome Remarks / Adv. Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Current listings level */}
                        <tr className="align-top font-bold bg-amber-500/5">
                          <td className="py-2">{selectedCaseItem.previousDate || 'Initial Filing'}</td>
                          <td className="py-2 text-amber-800 uppercase font-sans text-[10px] font-black">{selectedCaseItem.stage}</td>
                          <td className="py-2 font-mono text-slate-950">{selectedCaseItem.nextDate || 'None Scheduled'}</td>
                          <td className="py-2 text-[10px] italic leading-normal font-normal text-slate-800">
                            {selectedCaseItem.remarks || 'Pending decision'}
                            {selectedCaseItem.internalNotes && <p className="text-[9px] text-slate-400 not-italic font-mono mt-0.5">Office notes: {selectedCaseItem.internalNotes}</p>}
                          </td>
                        </tr>

                        {selectedCaseItem.hearingHistory.map(hist => (
                          <tr key={hist.id} className="align-top divide-y">
                            <td className="py-2 text-slate-500">{hist.previousDate || 'None'}</td>
                            <td className="py-2 uppercase text-slate-500 font-sans text-[10px]">{hist.stage}</td>
                            <td className="py-2 text-slate-500 font-mono">{hist.nextDate}</td>
                            <td className="py-2 text-[10px] text-slate-550 italic leading-relaxed">
                              {hist.remarks}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-center text-xs italic text-slate-400 py-12">No case selected for dossier generation.</p>
              )}
            </div>
          )}

          {/* ================= REPORT TYPE 3: Client status report ================= */}
          {selectedReportType === 'client-summary' && (
            <div className="space-y-4 font-serif">
              <div className="text-center font-sans tracking-tight mb-4 bg-slate-50 py-2 border rounded">
                <span className="text-xs font-bold text-slate-750 uppercase">Litigation dossiers linked to client: </span>
                <span className="text-xs font-black text-emerald-700 ml-1 ml-1">{selectedClientName || 'None'}</span>
              </div>

              {clientMatters.length === 0 ? (
                <p className="text-center text-xs italic text-slate-400 py-12">No matters found linked to client entity.</p>
              ) : (
                <div className="space-y-4">
                  {clientMatters.map((mat, idx) => (
                    <div key={mat.id} className="space-y-1 bg-slate-50/50 p-3 rounded border border-slate-150 relative">
                      <div className="flex items-start justify-between font-sans text-xs">
                        <span className="font-mono font-bold text-slate-500">{idx+1}. {mat.caseNumber}</span>
                        <span className="px-1.5 hover:bg-slate-200 rounded text-[9px] font-bold text-emerald-800 uppercase bg-emerald-50 border border-emerald-100">{mat.status}</span>
                      </div>
                      <h4 className="font-bold text-xs truncate py-0.5 mt-1">{mat.title}</h4>
                      <p className="text-[10px] text-slate-500 font-sans">Listed Court: {mat.courtName} ({mat.courtType})</p>
                      
                      <div className="grid gap-2 grid-cols-3 pt-2 text-[10px] text-slate-500 font-sans border-t border-slate-200 mt-2 font-mono">
                        <p>Prev Date: <span className="font-bold text-slate-700">{mat.previousDate || 'None'}</span></p>
                        <p>Next Date: <span className="font-bold text-slate-700 text-amber-600">{mat.nextDate}</span></p>
                        <p>Current Stage: <span className="font-sans font-bold uppercase text-slate-700 text-[9px] bg-slate-100 px-1 py-0.2 rounded inline-block">{mat.stage}</span></p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer signature line */}
          <div className="pt-20 border-t border-slate-200 flex justify-between text-[10px] text-slate-400 font-sans mt-8">
            <p><span style={{ color: '#C9A04A', fontWeight: 'bold', fontSize: '1.25rem' }}>Court Diary Pro</span> Report Service • {new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            <p className="font-serif">Verified Advocate Seal: _________________________</p>
          </div>

        </div>

      </div>
    </div>
  );
}
