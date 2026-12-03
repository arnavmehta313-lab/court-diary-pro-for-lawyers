import React, { useState, useMemo } from 'react';
import { 
  BookOpen, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Printer, 
  FileDown, 
  Filter, 
  X,
  Clock,
  ArrowUpDown,
  Move,
  CheckCircle,
  AlertTriangle,
  Check,
  Eye
} from 'lucide-react';
import { Case, CourtType, CaseCategory, getTodayDDMMYYYY, normalizeDateToDDMMYYYY, parseDDMMYYYY } from '../types';
import { COURT_TYPES, CASE_CATEGORIES } from '../data/mockData';
import InlineDateEdit from './InlineDateEdit';
import InlineJudgeEdit from './InlineJudgeEdit';
import InlineCourtEdit from './InlineCourtEdit';
import InlineStatusEdit from './InlineStatusEdit';
import InlineCourtNameEdit from './InlineCourtNameEdit';
import CauseListPrintPreview from './CauseListPrintPreview';

interface DailyDiaryViewProps {
  cases: Case[];
  selectedDate: string; // DD-MM-YYYY
  setSelectedDate: (date: string) => void;
  onUpdateCase: (c: Case) => void;
  onSelectCase: (c: Case) => void;
  userDisplayName: string;
}

export default function DailyDiaryView({ 
  cases, 
  selectedDate, 
  setSelectedDate,
  onUpdateCase,
  onSelectCase,
  userDisplayName
}: DailyDiaryViewProps) {
  const TODAY = getTodayDDMMYYYY();

  // Filters State
  const [filterCourtType, setFilterCourtType] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStage, setFilterStage] = useState<string>('');
  const [selectedSort, setSelectedSort] = useState<'court' | 'case-number' | 'parties'>('court');
  const [showFilters, setShowFilters] = useState(false);

  // Print Mode State
  const [printPreviewMode, setPrintPreviewMode] = useState(false);
  const [printLayoutType, setPrintLayoutType] = useState<'cause-list' | 'client-reminders'>('cause-list');

  // Drag-and-Drop Reschedule Simulator
  const [reschedulingCaseId, setReschedulingCaseId] = useState<string | null>(null);
  const [rescheduledDate, setRescheduledDate] = useState('');

  // Tracks cases whose nextDate was changed inline from this view.
  // They stay visible in the diary list with a "Rescheduled" badge
  // instead of silently vanishing when their date no longer matches selectedDate.
  const [rescheduledCaseIds, setRescheduledCaseIds] = useState<Set<string>>(new Set());

  const handleInlineUpdate = (updatedCase: Parameters<typeof onUpdateCase>[0], originalCase: typeof updatedCase) => {
    if (updatedCase.nextDate !== originalCase.nextDate) {
      setRescheduledCaseIds(prev => new Set(prev).add(updatedCase.id));
    }
    onUpdateCase(updatedCase);
  };

  // 1. Filtered cases listed on this specific date (from nextDate attribute)
  const listedCases = useMemo(() => {
    const totalCasesInStore = cases.length;
    
    // Total cases after date-matching
    const dateMatchedCases = cases.filter(c =>
      normalizeDateToDDMMYYYY(c.nextDate) === normalizeDateToDDMMYYYY(selectedDate) ||
      rescheduledCaseIds.has(c.id)
    );
    const totalAfterDateMatching = dateMatchedCases.length;

    // Total cases after status filtering (exclude cases starting with 'Disposed')
    const statusFilteredCases = dateMatchedCases.filter(c => !c.status.startsWith('Disposed'));
    const totalAfterStatusFiltering = statusFilteredCases.length;

    let result = [...statusFilteredCases];

    // Apply secondary filters
    if (filterCourtType) {
      result = result.filter(c => c.courtType === filterCourtType);
    }
    if (filterCategory) {
      result = result.filter(c => c.category === filterCategory);
    }
    if (filterStage) {
      result = result.filter(c => c.stage.toLowerCase().includes(filterStage.toLowerCase()));
    }

    const totalRendered = result.length;

    console.log("=== DAILY DIARY DIAGNOSTIC LOGGER ===");
    console.log("1. Total cases in Firestore for this user:", totalCasesInStore);
    console.log("2. Total cases after date-matching (nextDate matching selectedDate):", totalAfterDateMatching);
    console.log("3. Total cases after status filtering (excluding Disposed):", totalAfterStatusFiltering);
    console.log("4. Total cases actually rendered in print (after secondary filters):", totalRendered);
    console.log("=====================================");

    // Sorting block
    result.sort((a, b) => {
      if (selectedSort === 'court') {
        const courtA = `${a.courtType} ${a.courtName}`.toLowerCase();
        const courtB = `${b.courtType} ${b.courtName}`.toLowerCase();
        return courtA.localeCompare(courtB);
      }
      if (selectedSort === 'case-number') {
        return a.caseNumber.localeCompare(b.caseNumber);
      }
      if (selectedSort === 'parties') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    return result;
  }, [cases, selectedDate, filterCourtType, filterCategory, filterStage, selectedSort, rescheduledCaseIds]);

  // Navigate calendar days
  const handleOffsetDate = (days: number) => {
    const current = parseDDMMYYYY(selectedDate) || new Date();
    current.setDate(current.getDate() + days);
    const yyyy = current.getFullYear();
    const mm = String(current.getMonth() + 1).padStart(2, '0');
    const dd = String(current.getDate()).padStart(2, '0');
    setSelectedDate(`${dd}-${mm}-${yyyy}`);
  };

  // Drag simulation / instant drop reschedule
  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedulingCaseId || !rescheduledDate) return;

    const caseToMove = cases.find(c => c.id === reschedulingCaseId);
    if (caseToMove) {
      // Create trailing progression item
      const newHistoryItem = {
        id: 'h-move-' + Date.now(),
        previousDate: caseToMove.previousDate,
        nextDate: caseToMove.nextDate,
        stage: caseToMove.stage,
        remarks: caseToMove.remarks,
        internalNotes: 'Automated Date movement via interactive reschedule tool.'
      };

      const updated = {
        ...caseToMove,
        previousDate: caseToMove.nextDate,
        nextDate: rescheduledDate,
        hearingHistory: [newHistoryItem, ...caseToMove.hearingHistory],
        remarks: 'Hearing rescheduled to ' + rescheduledDate
      };

      onUpdateCase(updated);
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast(`Case rescheduled successfully to ${rescheduledDate}`, 'success');
      }
    }

    setReschedulingCaseId(null);
    setRescheduledDate('');
  };

  // Get all scheduled cases for this date to print a COMPLETE daily cause list, 
  // bypassing any temporary secondary screen filters currently active in the UI
  const activeScheduledCases = useMemo(() => {
    return cases.filter(c => 
      normalizeDateToDDMMYYYY(c.nextDate) === normalizeDateToDDMMYYYY(selectedDate)
    );
  }, [cases, selectedDate]);

  // Render Print Preview Overlay panel for litigation logs
  if (printPreviewMode) {
    return (
      <CauseListPrintPreview
        userDisplayName={userDisplayName}
        selectedDate={selectedDate}
        cases={activeScheduledCases}
        onClose={() => setPrintPreviewMode(false)}
      />
    );
  }

  return (
    <div className="space-y-6" id="daily-diary-view-root">
      
      {/* Date Navigation & Diary Header */}
      <div className="bg-surface rounded-xl border border-slate-100 p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-500 p-2 text-slate-950">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="font-sans text-xl font-bold text-slate-950 tracking-tight">Daily Court Diary</h2>
              <p className="text-xs text-slate-500">Listed dockets and hearings on selected dates</p>
            </div>
          </div>

          {/* Core Date Selector Nav widget */}
          <div className="flex items-center gap-2 bg-slate-50/80 p-1.5 rounded-lg border border-slate-200 max-w-sm">
            <button
              onClick={() => handleOffsetDate(-1)}
              className="p-1.5 rounded hover:bg-surface text-slate-600 hover:text-slate-950 transition-all font-bold"
              id="diary-prev-day-btn"
            >
              <ChevronLeft size={16} />
            </button>
            
            <div className="flex items-center gap-1">
              <Calendar size={13} className="text-amber-500" />
              <input
                type="date"
                id="diary-date-picker"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs font-bold font-mono outline-none text-slate-900 text-center w-28 cursor-pointer"
              />
            </div>

            <button
              onClick={() => handleOffsetDate(1)}
              className="p-1.5 rounded hover:bg-surface text-slate-600 hover:text-slate-950 transition-all font-bold"
              id="diary-next-day-btn"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Secondary controls: Print trigger, Filters toggler */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <div className="flex items-center gap-2">
            {/* Sorting */}
            <span className="text-xs text-slate-400 font-mono">Sort:</span>
            <select
              id="diary-sort-select"
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value as any)}
              className="p-1 px-1.5 text-xs bg-slate-100 border border-transparent hover:border-slate-200 rounded text-slate-800 focus:outline-none"
            >
              <option value="court">Group Court-wise</option>
              <option value="case-number">By Case Number</option>
              <option value="parties">By Party Name</option>
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              id="diary-toggle-filters-btn"
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                showFilters || filterCourtType || filterCategory || filterStage
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'bg-surface border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter size={13} />
              <span>Filters</span>
            </button>
            <button
              id="diary-cause-list-print-btn"
              onClick={() => setPrintPreviewMode(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 border border-transparent hover:bg-ink-800 text-slate-50 px-3.5 py-1.5 text-xs font-semibold shadow transition-all"
            >
              <Printer size={13} className="text-amber-400" />
              <span>Print Preview</span>
            </button>
          </div>
        </div>

        {/* Dynamic filters panel */}
        {showFilters && (
          <div className="grid gap-4.5 grid-cols-1 sm:grid-cols-4 p-4 bg-slate-50 rounded-lg border border-slate-150 transition-all">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Court Jurisdiction</label>
              <select
                id="diary-filter-court"
                value={filterCourtType}
                onChange={(e) => setFilterCourtType(e.target.value)}
                className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
              >
                <option value="">All Courts</option>
                {COURT_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Litigation Category</label>
              <select
                id="diary-filter-category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
              >
                <option value="">All Categories</option>
                {CASE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase font-mono">Stage keyword</label>
              <input
                type="text"
                id="diary-filter-stage-term"
                placeholder="e.g. Evidence"
                value={filterStage}
                onChange={(e) => setFilterStage(e.target.value)}
                className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setFilterCourtType('');
                  setFilterCategory('');
                  setFilterStage('');
                }}
                className="text-xs text-slate-400 hover:text-slate-800 underline pb-1"
              >
                Reset diary filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Diary Table & Drag Reschedule dialog */}
      <div className="grid gap-6 md:grid-cols-12 items-start">
        
        {/* Left Card: Reschedule Panel Simulator if selected (Drag-and-Drop representation) */}
        {reschedulingCaseId && (
          <div className="md:col-span-4 bg-surface p-5 rounded-xl border border-amber-300 shadow bg-gradient-to-br from-amber-50/10 to-amber-50/30 ring-2 ring-amber-500/10" id="reschedule-simulator-widget">
            <div className="flex items-center justify-between border-b pb-2 mb-3">
              <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                <Move size={14} className="text-amber-500" />
                <span>Reschedule Simulator</span>
              </h4>
              <button onClick={() => setReschedulingCaseId(null)} className="text-slate-400 hover:text-slate-700">
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleRescheduleSubmit} className="space-y-3">
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Simulates dragging <span className="font-bold text-slate-900">{cases.find(c => c.id === reschedulingCaseId)?.caseNumber}</span> out of today's grid and dropping it onto a new index date.
              </p>
              
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase font-mono">Pick Target Drop Date</label>
                <input
                  type="date"
                  required
                  id="simulator-drop-date"
                  min={TODAY}
                  value={rescheduledDate}
                  onChange={(e) => setRescheduledDate(e.target.value)}
                  className="w-full p-2 text-xs bg-surface border rounded-lg focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReschedulingCaseId(null)}
                  className="flex-1 text-xs py-1.5 rounded border border-slate-200 hover:bg-surface text-slate-500"
                >
                  Cancel Drop
                </button>
                <button
                  type="submit"
                  id="simulator-conclude-btn"
                  className="flex-1 text-xs py-1.5 rounded bg-amber-500 font-bold text-slate-950"
                >
                  Conclude Move
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Main List Column */}
        <div className={`bg-surface rounded-xl border border-slate-100 shadow-sm overflow-hidden ${reschedulingCaseId ? 'md:col-span-8' : 'md:col-span-12'}`}>
          {listedCases.length === 0 ? (
            <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center">
              <Calendar size={48} className="text-slate-200 mb-3" />
              <p className="font-bold text-slate-700 text-sm">No court listings for this date</p>
              <p className="text-xs text-slate-450 mt-1">There are no trial hearings scheduled on {selectedDate}. Choose another date on the calendar.</p>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setSelectedDate(TODAY)}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Go to Today
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                    <th className="py-3 px-4 w-12 text-center">S.No</th>
                    <th className="py-3 px-3">Case details & Number</th>
                    <th className="py-3 px-3">Court / Juris</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Stage of case</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Primary Client contact</th>
                    <th className="py-3 px-3">Court remarks</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {listedCases.map((c, index) => (
                    <tr 
                      key={c.id} 
                      id={`diary-row-${c.id}`} 
                      onClick={() => onSelectCase(c)}
                      className="hover:bg-amber-50/10 cursor-pointer transition-colors"
                    >
                      
                      {/* S.No */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-400">{index + 1}</td>

                      {/* Title Party */}
                      <td className="py-3.5 px-3 max-w-[200px]">
                        <div>
                          <p onClick={(e) => { e.stopPropagation(); onSelectCase(c); }} className="font-sans font-bold text-slate-900 text-xs cursor-pointer hover:text-amber-600 break-words whitespace-normal">{c.title}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1" onClick={(e) => e.stopPropagation()}>
                            <span className="font-mono text-[9px] font-semibold bg-slate-100 text-slate-500 px-1 py-0.2 rounded inline-block">
                              {c.caseNumber}
                            </span>
                            {c.cnrNumber && (
                              <span className="font-mono text-[9px] font-semibold bg-indigo-50 text-indigo-600 px-1 py-0.2 rounded inline-block border border-indigo-100">
                                CNR: {c.cnrNumber}
                              </span>
                            )}
                            {rescheduledCaseIds.has(c.id) && (
                              <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block">
                                Rescheduled ✓
                              </span>
                            )}
                            <InlineDateEdit 
                              initialDate={c.nextDate} 
                              onSave={async (newDateStr) => {
                                handleInlineUpdate({
                                  ...c,
                                  previousDate: c.nextDate || '',
                                  nextDate: newDateStr
                                }, c);
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Court Name */}
                      <td className="py-3.5 px-3 max-w-[150px]">
                        <div>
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
                          <div className="mt-0.5" onClick={(e) => e.stopPropagation()}>
                            <InlineCourtEdit
                              initialCourt={c.courtType}
                              onSave={async (newCourt) => {
                                onUpdateCase({
                                  ...c,
                                  courtType: newCourt
                                });
                              }}
                            />
                          </div>
                          <div className="mt-0.5" onClick={(e) => e.stopPropagation()}>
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
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3 max-w-[120px] truncate text-[11px] text-slate-500">
                        {c.category}
                      </td>

                      {/* Stage */}
                      <td className="py-3.5 px-3">
                        <span className="inline-block bg-purple-50 text-purple-700 border border-purple-100 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase font-mono">
                          {c.stage}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <InlineStatusEdit
                          initialStatus={c.status}
                          onSave={async (newStatus) => {
                            onUpdateCase({
                              ...c,
                              status: newStatus
                            });
                          }}
                        />
                      </td>

                      {/* Client */}
                      <td className="py-3.5 px-3 max-w-[180px]">
                        {c.clients && c.clients.length > 0 ? (
                          <div className="space-y-0.5 text-left">
                            <div className="space-y-0.5">
                              {c.clients.slice(0, 2).map((client, idx) => (
                                <span key={client.id || idx} className="font-sans font-semibold text-slate-800 text-[10px] sm:text-[10.5px] leading-tight block break-words whitespace-normal">
                                  {client.name}
                                </span>
                              ))}
                              {c.clients.length > 2 && (
                                <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1 rounded border border-amber-200/40 inline-block">
                                  +{c.clients.length - 2} more
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-[9px] text-slate-400 mt-0.5">
                              {c.clients[0].mobile || 'N/A'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">No Client</span>
                        )}
                      </td>

                      {/* Remarks */}
                      <td className="py-3.5 px-3 max-w-[160px] truncate leading-relaxed text-slate-600 italic text-[11px]" title={c.remarks}>
                        {c.remarks || '-'}
                      </td>

                      {/* Reschedule simulator & Deep view */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end items-center gap-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {/* Drag sim button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setReschedulingCaseId(c.id);
                              setRescheduledDate(c.nextDate);
                            }}
                            title="Reschedule Drag Drop Simulation"
                            className="p-1 px-1.5 rounded border border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100 font-bold text-[10px] flex items-center gap-1 transition-all"
                          >
                            <Move size={10} />
                            <span>Drag Move</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCase(c);
                            }}
                            id={`diary-sheet-btn-${c.id}`}
                            className="p-1 px-1.5 rounded border text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 font-semibold text-[10px]"
                          >
                            Dossier
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card View - No horizontal scrolling */}
            <div className="block md:hidden space-y-4">
              {listedCases.map((c, index) => {
                return (
                  <div
                    key={c.id}
                    id={`diary-card-mobile-${c.id}`}
                    onClick={() => onSelectCase(c)}
                    className="p-4 bg-surface rounded-xl border border-slate-200/85 shadow-sm space-y-4 cursor-pointer transition-all hover:border-amber-400 relative"
                  >
                    {/* S.No and Status */}
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        S.No: {index + 1}
                      </span>
                      <div onClick={(e) => e.stopPropagation()}>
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
                    </div>

                    {/* Case Title & Number & Next Date */}
                    <div className="space-y-1">
                      <h4 className="font-sans font-bold text-slate-900 text-xs sm:text-sm tracking-tight hover:text-amber-600">
                        {c.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1" onClick={(e) => e.stopPropagation()}>
                        <span className="font-mono text-[9px] font-semibold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                          {c.caseNumber}
                        </span>
                        {c.cnrNumber && (
                          <span className="font-mono text-[9px] font-semibold bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded border border-indigo-100">
                            CNR: {c.cnrNumber}
                          </span>
                        )}
                        {rescheduledCaseIds.has(c.id) && (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Rescheduled ✓
                          </span>
                        )}
                        <InlineDateEdit 
                          initialDate={c.nextDate} 
                          onSave={async (newDateStr) => {
                            handleInlineUpdate({
                              ...c,
                              previousDate: c.nextDate || '',
                              nextDate: newDateStr
                            }, c);
                          }}
                        />
                      </div>
                    </div>

                    {/* Court / Jurisdiction details */}
                    <div className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-100/80 space-y-2">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                        Court / Jurisdiction
                      </span>
                      <div className="space-y-2">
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
                        <div onClick={(e) => e.stopPropagation()}>
                          <InlineCourtEdit
                            initialCourt={c.courtType}
                            onSave={async (newCourt) => {
                              onUpdateCase({
                                ...c,
                                courtType: newCourt
                              });
                            }}
                          />
                        </div>
                        <div onClick={(e) => e.stopPropagation()}>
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
                      </div>
                    </div>

                    {/* Category & Stage */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 p-2 rounded border border-slate-100">
                        <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          Category
                        </span>
                        <span className="font-semibold text-slate-700">{c.category || 'N/A'}</span>
                      </div>
                      <div className="bg-amber-50/20 p-2 rounded border border-amber-100/30">
                        <span className="block text-[9px] font-bold text-amber-800 uppercase tracking-wider">
                          Stage
                        </span>
                        <span className="font-bold text-amber-950">{c.stage || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Primary Client Contacts */}
                    <div className="space-y-1">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                        Primary Client Contacts
                      </span>
                      {c.clients && c.clients.length > 0 ? (
                        <div className="space-y-1.5 text-xs">
                          {c.clients.map((client, idx) => (
                            <div key={client.id || idx} className="text-slate-700 bg-slate-50/40 border border-slate-100/50 rounded p-1.5 space-y-0.5">
                              <span className="font-bold text-slate-800 block text-[11px]">{client.name}</span>
                              <div className="flex flex-wrap gap-x-2 text-slate-500 font-mono text-[9px]">
                                {client.mobile && <span>Ph: {client.mobile}</span>}
                                {client.email && <span className="break-all">Em: {client.email}</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No Client</span>
                      )}
                    </div>

                    {/* Court Remarks */}
                    {c.remarks && (
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-150 text-xs">
                        <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          Remarks
                        </span>
                        <p className="text-slate-650 italic mt-0.5 leading-relaxed">{c.remarks}</p>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => {
                          setReschedulingCaseId(c.id);
                          setRescheduledDate(c.nextDate);
                        }}
                        className="p-1 px-2.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px] border border-amber-200/50 flex items-center gap-1 transition-all"
                      >
                        Reschedule
                      </button>
                      <button
                        onClick={() => onSelectCase(c)}
                        title="View / Edit Case Details"
                        className="p-1 px-2.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-750 font-semibold text-[11px] border border-slate-200/50 flex items-center gap-1 transition-all"
                      >
                        <Eye size={12} />
                        <span>Dossier</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
