import { useState, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  User, 
  ChevronLeft,
  ChevronRight, 
  Briefcase, 
  FileText,
  Clock,
  Printer,
  CalendarDays,
  AlertCircle,
  Check
} from 'lucide-react';
import { Case, isDateBeforeToday, normalizeDateToDDMMYYYY, parseDDMMYYYY } from '../types';
import { COURT_TYPES } from '../data/mockData';
import InlineDateEdit from './InlineDateEdit';
import InlineJudgeEdit from './InlineJudgeEdit';
import InlineCourtEdit from './InlineCourtEdit';
import InlineStatusEdit from './InlineStatusEdit';
import InlineCourtNameEdit from './InlineCourtNameEdit';
import CauseListPrintPreview from './CauseListPrintPreview';

interface CalendarViewProps {
  cases: Case[];
  onSelectCase: (c: Case) => void;
  userDisplayName?: string;
  onUpdateCase: (updatedCase: Case) => void;
}

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarView({ cases, onSelectCase, userDisplayName, onUpdateCase }: CalendarViewProps) {
  // Calendar defaults to the current date dynamically
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [printPreviewMode, setPrintPreviewMode] = useState(false);
  const [navDate, setNavDate] = useState<Date>(new Date()); // Start on current system month

  // Tracks cases rescheduled inline from calendar — keeps them visible on the same day tile.
  const [rescheduledCaseIds, setRescheduledCaseIds] = useState<Set<string>>(new Set());

  const handleInlineUpdate = (updatedCase: Parameters<typeof onUpdateCase>[0], originalCase: typeof updatedCase) => {
    if (updatedCase.nextDate !== originalCase.nextDate) {
      setRescheduledCaseIds(prev => new Set(prev).add(updatedCase.id));
    }
    onUpdateCase(updatedCase);
  };

  // Helper: Format date safely as DD-MM-YYYY
  const formatDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${day}-${month}-${year}`;
  };

  const selectedDateStr = formatDateString(selectedDate);

  // Helper to compare case nextDate (which is standardized to DD-MM-YYYY) against gridDateStr (which is also DD-MM-YYYY)
  const isSameDate = (caseDateStr: string | undefined, gridDateStr: string): boolean => {
    if (!caseDateStr) return false;
    const normalized = normalizeDateToDDMMYYYY(caseDateStr);
    return normalized === gridDateStr;
  };

  // Helper: format DD Month YYYY (e.g. 14 June 2026)
  const formatFullDateHeader = (date: Date): string => {
    const day = date.getDate();
    const monthName = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${monthName} ${year}`;
  };

  const navMonthName = monthNames[navDate.getMonth()];
  const navYearName = navDate.getFullYear();

  const handlePrevMonth = () => {
    setNavDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setNavDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Get cases matching selectedDateStr using format-agnostic helper
  const scheduledCases = useMemo(() => {
    return cases.filter(c => {
      const caseDate = c.nextDate || (c as any).hearingDate;
      return isSameDate(caseDate, selectedDateStr) || rescheduledCaseIds.has(c.id);
    });
  }, [cases, selectedDateStr, rescheduledCaseIds]);

  // Create a lookback map/set for quick rendering of date cell highlights
  const hearingDatesSet = useMemo(() => {
    const dates = new Set<string>();
    cases.forEach(c => {
      const caseDate = c.nextDate || (c as any).hearingDate;
      if (caseDate) {
        dates.add(caseDate);
      }
    });
    return dates;
  }, [cases]);

  // Generate calendar days
  const gridCells = useMemo(() => {
    const year = navDate.getFullYear();
    const month = navDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const startIdx = firstDay.getDay(); // Day of week (0 to 6)
    const totalDays = new Date(year, month + 1, 0).getDate();
    const totalPrevDays = new Date(year, month, 0).getDate();

    const cells: { date: Date; isCurrentMonth: boolean; key: string }[] = [];

    // Prev month padding
    for (let i = startIdx - 1; i >= 0; i--) {
      const dayNum = totalPrevDays - i;
      cells.push({
        date: new Date(year, month - 1, dayNum),
        isCurrentMonth: false,
        key: `prev-${dayNum}`
      });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        date: new Date(year, month, d),
        isCurrentMonth: true,
        key: `curr-${d}`
      });
    }

    // Next month padding to fill exactly 6 rows (42 columns)
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        date: new Date(year, month + 1, d),
        isCurrentMonth: false,
        key: `next-${d}`
      });
    }

    return cells;
  }, [navDate]);

  if (printPreviewMode) {
    return (
      <CauseListPrintPreview
        userDisplayName={userDisplayName || 'Advocate'}
        selectedDate={selectedDateStr}
        cases={scheduledCases}
        onClose={() => setPrintPreviewMode(false)}
      />
    );
  }

  return (
    <div className="space-y-6 print:p-0" id="calendar-planner-root">
      
      {/* Dynamic media print configuration strictly aligned to A4 Portrait specs */}
      <style>{`
        @media print {
          /* Allow pages to break normally and prevent clipping */
          html, body, #court-diary-app-container, .flex, .flex-col, .overflow-hidden, .h-screen, .w-screen, .flex-1 {
            height: auto !important;
            min-height: auto !important;
            max-height: none !important;
            overflow: visible !important;
            overflow-y: visible !important;
            display: block !important;
            position: static !important;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-hearing-list-area, #printable-hearing-list-area * {
            visibility: visible !important;
          }
          #printable-hearing-list-area {
            display: block !important;
            position: relative !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: "Arial", "Times New Roman", serif !important;
            font-size: 11pt !important;
            margin: 0 !important;
            padding: 1.5cm !important;
          }
          .cause-print-table {
            width: 100% !important;
            border-collapse: collapse !important;
            margin-top: 20px !important;
            margin-bottom: 20px !important;
            font-family: "Arial", "Times New Roman", serif !important;
            font-size: 11pt !important;
          }
          .cause-print-table th, .cause-print-table td {
            border: 1px solid #000000 !important;
            padding: 8px !important;
            text-align: left !important;
            vertical-align: top !important;
          }
          .cause-print-table th {
            background-color: #f3f4f6 !important;
            font-weight: bold !important;
          }
          .cause-print-table tr:nth-child(even) {
            background-color: #f9fafb !important;
          }
          /* Hide screen headers/sidebars during printing */
          nav, aside, header, footer, button, .print-hidden {
            display: none !important;
          }
          
          /* Prevent row splitting across pages */
          .cause-print-table tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Page Header (Hidden during standard print) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface rounded-xl border border-slate-150 p-5 shadow-sm print-hidden">
        <div>
          <h2 className="font-sans text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarIcon className="text-amber-500 w-6 h-6" />
            Calendar Planner
          </h2>
          <p className="text-sm text-slate-500 mt-1 font-sans">
            Browse legal listings chronologically. Click any date to load that day's scheduled advocate briefs in the table below.
          </p>
        </div>
        <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 font-medium text-slate-600 font-mono">
          Interactive Case Tracker • Real-time Sync
        </div>
      </div>

      {/* Calendar Area Container (Hidden during standard print) */}
      <div className="bg-surface rounded-xl border border-slate-150 p-6 shadow-sm print-hidden">
        
        {/* Customized Month Navigation Header */}
        <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-4">
          <h3 className="font-sans font-bold text-lg text-slate-900" id="calendar-month-year-header">
            {navMonthName} {navYearName}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrevMonth}
              className="p-2 border rounded-lg hover:bg-slate-50 bg-surface shadow-xs transition cursor-pointer text-slate-600 hover:text-slate-900"
              title="Previous Month"
              id="calendar-prev-month-btn"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-2 border rounded-lg hover:bg-slate-50 bg-surface shadow-xs transition cursor-pointer text-slate-600 hover:text-slate-900"
              title="Next Month"
              id="calendar-next-month-btn"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* 7-column Weekday header */}
        <div className="grid grid-cols-7 gap-1 md:gap-2 text-center mb-2">
          {weekdays.map(day => (
            <div key={day} className="text-xs font-mono font-bold uppercase text-slate-400 py-1 select-none">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid Days */}
        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {gridCells.map((cell) => {
            const dateStr = formatDateString(cell.date);
            const isSelected = dateStr === selectedDateStr;
            const isToday = formatDateString(new Date()) === dateStr;
            const cellCases = cases.filter(c => {
              const caseDate = c.nextDate || (c as any).hearingDate;
              return isSameDate(caseDate, dateStr);
            });
            const hasCases = cellCases.length > 0;

            return (
              <button
                key={cell.key}
                onClick={() => {
                  setSelectedDate(cell.date);
                  // Auto shift nav window if clicking elements in neighboring months
                  if (!cell.isCurrentMonth) {
                    setNavDate(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
                  }
                }}
                className={`h-16 md:h-20 w-full flex flex-col justify-between p-2 rounded-xl transition border text-left cursor-pointer relative group ${
                  isSelected
                    ? 'bg-[#1B2A4A] border-[#1B2A4A] ring-2 ring-amber-400 font-bold shadow-md'
                    : isToday
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                      : !cell.isCurrentMonth
                        ? 'opacity-35 bg-slate-50/50 text-slate-400 border-transparent pointer-events-auto'
                        : 'bg-surface hover:bg-slate-50 border-slate-150 hover:border-slate-300 text-slate-800'
                }`}
                id={`calendar-tile-${dateStr}`}
              >
                {/* Prominent cell date number */}
                <span 
                  className="text-xs md:text-sm font-bold block"
                  style={{ color: isSelected ? '#FFFFFF' : undefined }}
                >
                  {cell.date.getDate()}
                </span>

                {/* Visible indicator / coloured dots or badges */}
                {hasCases && (
                  <div className="mt-auto flex items-center gap-0.5 sm:gap-1">
                    <span className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full shrink-0 ${isSelected ? 'bg-amber-400' : 'bg-amber-500'} shadow-xs`} />
                    <span className={`text-[9px] md:text-[10px] font-bold ${isSelected ? 'text-amber-200' : 'text-slate-500'}`}>
                      {cellCases.length}<span className="hidden sm:inline"> {cellCases.length === 1 ? 'case' : 'cases'}</span>
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date Table Section Directly Below the Calendar (Hidden during standard print) */}
      <div className="bg-surface rounded-xl border border-slate-150 p-6 shadow-sm print-hidden" id="selected-date-case-table-section">
        
        {/* Heading above table matching exact DD Month YYYY specification */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
          <div>
            <span className="text-[10px] font-bold tracking-wider uppercase text-amber-600 font-mono block">
              CAUSE LIST DETAILS
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 mt-0.5" id="date-table-header">
              {formatFullDateHeader(selectedDate)}
            </h3>
          </div>

          {/* Conditional Print Action (Hidden completely if no cases exist) */}
          {scheduledCases.length > 0 && (
            <button
              onClick={() => setPrintPreviewMode(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1B2A4A] hover:bg-[#14213D] text-white text-xs font-semibold rounded-lg shadow-sm hover:shadow transition-all cursor-pointer"
              id="print-diary-btn"
            >
              <Printer size={14} className="text-amber-400" />
              <span>Print Preview for {formatFullDateHeader(selectedDate)}</span>
            </button>
          )}
        </div>

        {/* Case List Table */}
        {scheduledCases.length === 0 ? (
          <div className="py-12 text-center" id="empty-hearings-banner">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400 mb-3 border border-slate-200">
              <Clock size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-800">No hearings scheduled for this date</p>
            <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
              There are no registered litigation listings scheduled under your profile for this specific calendar day.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop View Table */}
            <div className="hidden md:block overflow-x-auto w-full border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs md:text-sm font-sans" id="screen-case-table">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3 border-r border-slate-200">Sr. No.</th>
                    <th className="p-3 border-r border-slate-200">Case Number</th>
                    <th className="p-3 border-r border-slate-200">Case Type</th>
                    <th className="p-3 border-r border-slate-200">Court / Forum</th>
                    <th className="p-3 border-r border-slate-200">Party Names</th>
                    <th className="p-3 border-r border-slate-200">Judge Name</th>
                    <th className="p-3 border-r border-slate-200">Last 2 Hearings</th>
                    <th className="p-3 border-r border-slate-200 text-emerald-800 font-mono font-bold">Next Date</th>
                    <th className="p-3 border-r border-slate-200">Stage of Case</th>
                    <th className="p-3 border-r border-slate-200">Status</th>
                    <th className="p-3 border-r border-slate-200">Remarks</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {scheduledCases.map((c, idx) => (
                    <tr 
                      key={c.id} 
                      onClick={() => onSelectCase(c)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="p-3 border-r border-slate-200 font-mono font-bold text-center text-slate-500 bg-slate-50/50">{idx + 1}</td>
                      <td className="p-3 border-r border-slate-200 font-mono font-semibold text-slate-800">
                        <span>{c.caseNumber}</span>
                        {c.cnrNumber && (
                          <span className="font-mono text-[9px] font-semibold bg-indigo-50 text-indigo-600 px-1 py-0.2 rounded inline-block border border-indigo-100 ml-1">
                            CNR: {c.cnrNumber}
                          </span>
                        )}
                      </td>
                      <td className="p-3 border-r border-slate-200 text-slate-600">{c.category}</td>
                      <td className="p-3 border-r border-slate-200 text-slate-600">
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
                        <div className="mt-1" onClick={(e) => e.stopPropagation()}>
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
                      </td>
                      <td className="p-3 border-r border-slate-200 max-w-[220px]">
                        <div className="font-sans font-semibold text-slate-900 text-xs break-words">{c.title}</div>
                        {c.clients && c.clients.length > 0 && (
                          <div className="mt-1 text-slate-500 font-medium text-[9.5px] sm:text-[10px] leading-tight space-y-0.5">
                            <span className="text-[9px] tracking-wider uppercase font-bold text-slate-400 block mb-0.5">Client:</span>
                            <div className="space-y-0.5">
                              {c.clients.slice(0, 2).map((client, idx) => (
                                <span key={client.id || idx} className="font-semibold text-slate-700 block break-words whitespace-normal">
                                  {client.name}
                                </span>
                              ))}
                              {c.clients.length > 2 && (
                                <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1 rounded border border-amber-200/40 inline-block mt-0.5">
                                  +{c.clients.length - 2} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="p-3 border-r border-slate-200 text-slate-650 italic">{c.judgeName || 'Not Assigned'}</td>
                      <td className="p-3 border-r border-slate-200">
                        {c.hearingHistory && c.hearingHistory[1] ? (
                          <div className="font-mono text-[10px] text-slate-400 mb-1">
                            <span className="text-[9px] uppercase font-bold text-slate-300 block">2nd Last</span>
                            {c.hearingHistory[1].nextDate || '—'}
                          </div>
                        ) : null}
                        <div className="font-mono text-slate-500 text-xs">
                          <span className="text-[9px] uppercase font-bold text-slate-300 block">Last</span>
                          {c.previousDate || '—'}
                        </div>
                      </td>
                      <td className="p-3 border-r border-slate-200 font-mono font-bold" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-1">
                          {rescheduledCaseIds.has(c.id) && (
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 block w-fit font-sans">
                              Rescheduled ✓
                            </span>
                          )}
                          <InlineDateEdit 
                            initialDate={c.nextDate} 
                            isOverdue={isDateBeforeToday(c.nextDate) && c.status === 'Active'} 
                            onSave={async (newDateStr) => {
                              handleInlineUpdate({
                                ...c,
                                previousDate: c.nextDate || '',
                                nextDate: newDateStr
                              }, c);
                            }}
                          />
                        </div>
                      </td>
                      <td className="p-3 border-r border-slate-200">
                        <span className="inline-block bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium text-[10px]">
                          {c.stage}
                        </span>
                      </td>
                      <td className="p-3 border-r border-slate-200" onClick={(e) => e.stopPropagation()}>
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
                      <td className="p-3 border-r border-slate-200 text-slate-505 truncate max-w-[200px]" title={c.remarks}>{c.remarks || 'No remarks recorded'}</td>
                      <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onSelectCase(c)}
                          className="p-1 px-1.5 rounded border text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 font-semibold text-[10px]"
                        >
                          Dossier
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card View - No horizontal scrolling */}
            <div className="block md:hidden space-y-4">
              {scheduledCases.map((c, index) => {
                return (
                  <div
                    key={c.id}
                    id={`calendar-card-mobile-${c.id}`}
                    onClick={() => onSelectCase(c)}
                    className="p-4 bg-surface rounded-xl border border-slate-200/85 shadow-sm space-y-4 cursor-pointer transition-all hover:border-amber-400 relative animate-fade-in"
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

                    {/* Case Title, Number & Next Date */}
                    <div className="space-y-1">
                      <span className="inline-block px-1.5 py-0.5 rounded text-[9px] bg-slate-100 font-bold uppercase text-slate-600 mb-1 border border-slate-200/50">
                        {c.category}
                      </span>
                      <h4 className="font-sans font-bold text-slate-900 text-xs sm:text-sm tracking-tight hover:text-amber-600 break-words whitespace-normal">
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
                          isOverdue={isDateBeforeToday(c.nextDate) && c.status === 'Active'} 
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

                    {/* Remarks and Clients */}
                    <div className="text-xs text-slate-600 space-y-2">
                      {c.remarks && (
                        <p className="italic bg-slate-50 p-2 rounded border border-slate-100 leading-normal">
                          <strong className="font-sans font-semibold text-slate-700 not-italic text-[10px] block uppercase">Remarks:</strong>
                          {c.remarks}
                        </p>
                      )}
                      
                      {c.clients && c.clients.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[10px] tracking-wider uppercase font-bold text-slate-400 block mb-1">Clients Involved:</span>
                          <div className="flex flex-wrap gap-1">
                            {c.clients.map((client, idx) => (
                              <span key={client.id || idx} className="text-[10px] bg-slate-100 border border-slate-200/60 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                                {client.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions footer */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                      <div className="text-[10px] text-slate-400 font-mono space-y-0.5">
                        {c.hearingHistory && c.hearingHistory[1] && (
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-300">2nd Last: </span>
                            {c.hearingHistory[1].nextDate || '—'}
                          </div>
                        )}
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-300">Last: </span>
                          {c.previousDate || 'None'}
                        </div>
                      </div>
                      <button
                        onClick={() => onSelectCase(c)}
                        className="p-1 px-2.5 rounded border text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 font-semibold text-[10px]"
                      >
                        Dossier
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ========================================== */}
      {/* PERFECT PRINT PREVIEW BLOCK (FEATURES 2)   */}
      {/* ========================================== */}
      {scheduledCases.length > 0 && (
        <div 
          id="printable-hearing-list-area" 
          className="hidden space-y-8 bg-surface text-slate-950 p-6 print-page font-serif"
        >
          {/* Main Legal Header branding */}
          <div className="text-center space-y-1.5 border-b-2 border-double border-ink-900 pb-5">
            <h1 className="text-2xl font-bold uppercase tracking-tight text-slate-950 font-serif">
              {userDisplayName && userDisplayName.trim() !== '' 
                ? (userDisplayName.includes('@') ? `OFFICE OF ${userDisplayName.toUpperCase()}` : `OFFICE OF ADVOCATE ${userDisplayName.toUpperCase()}`)
                : 'OFFICE OF ADVOCATE PUNIT MEHTA'
              }
            </h1>
            <p className="text-sm font-sans tracking-wide text-slate-600">
              Chambers: Suite 405, Court Chambers, Fort, Mumbai 400001 • Contact: 9820098200
            </p>
            <div className="mt-4 inline-block bg-slate-100 px-4 py-1 text-xs font-mono font-bold tracking-wider uppercase border border-slate-300">
              CAUSE LIST FOR DATE: {selectedDateStr} ({parseDDMMYYYY(selectedDateStr).toLocaleDateString('en-US', { weekday: 'long' })})
            </div>
          </div>

          <div className="space-y-6">
            {scheduledCases.length === 0 ? (
              <p className="text-center py-12 text-sm italic text-slate-400">No matters listed on the judicial diary sheet for this date.</p>
            ) : (
              <div className="space-y-6">
                {/* Court Wise grouping representation */}
                {COURT_TYPES.map(courtType => {
                  const casesInCourt = scheduledCases.filter(c => c.courtType === courtType);
                  if (casesInCourt.length === 0) return null;
                  
                  return (
                    <div key={courtType} className="space-y-3">
                      <h3 className="font-sans font-extrabold text-sm border-b border-ink-950 pb-1 uppercase tracking-wide text-slate-900">
                        COURT BOUND: {courtType}
                      </h3>
                      
                      <table className="w-full text-xs text-left border-collapse font-serif">
                        <thead>
                          <tr className="border-b border-ink-900 font-bold text-[11px]">
                            <th className="py-2 w-10 text-center">S.No</th>
                            <th className="py-2 w-36">Case Number</th>
                            <th className="py-2 w-52">Parties / Counsel</th>
                            <th className="py-2 w-32">Stage of case</th>
                            <th className="py-2">Court Remarks / Outcome</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-300">
                          {casesInCourt.map((c, ix) => (
                            <tr key={c.id} className="align-top">
                              <td className="py-2.5 text-center font-mono font-semibold text-slate-500">{ix+1}</td>
                              <td className="py-2.5 font-mono font-bold text-slate-900">
                                {c.caseNumber}
                                <span className="block text-[10px] text-slate-400 font-sans font-normal">{c.courtName}</span>
                                {c.judgeName && c.judgeName.trim() !== '' && c.judgeName !== 'Not Assigned' && (
                                  <span className="block text-[9.5px] text-slate-500 font-sans font-normal italic">Judge: {c.judgeName}</span>
                                )}
                              </td>
                              <td className="py-2.5 text-black">
                                <span className="font-bold block">{c.title}</span>
                                <span className="block text-[10px] text-slate-400 font-sans">Client: {c.clients && c.clients[0]?.name || 'N/A'} ({c.clients && c.clients[0]?.mobile || ''})</span>
                              </td>
                              <td className="py-2.5">
                                <span className="font-semibold">{c.stage}</span>
                              </td>
                              <td className="py-2.5 text-[11px] leading-relaxed text-slate-700 italic">
                                {c.remarks || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-16 border-t border-slate-200 flex justify-between text-[11px] text-slate-400 font-sans">
            <p>Generated via <span style={{ color: '#F59E0B', fontWeight: 'bold', fontSize: '1.25rem' }}>Court Diary Pro</span> System</p>
            <p className="font-serif">Authorized Signature: _________________________</p>
          </div>
        </div>
      )}

    </div>
  );
}
