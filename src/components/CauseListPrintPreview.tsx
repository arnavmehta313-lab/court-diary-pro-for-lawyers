import React from 'react';
import { X, Printer, Scale, Calendar as CalendarIcon, Phone } from 'lucide-react';
import { Case, parseDDMMYYYY } from '../types';
import { COURT_TYPES } from '../data/mockData';

interface CauseListPrintPreviewProps {
  userDisplayName: string;
  selectedDate: string; // DD-MM-YYYY
  cases: Case[];
  onClose: () => void;
}

export default function CauseListPrintPreview({
  userDisplayName,
  selectedDate,
  cases,
  onClose,
}: CauseListPrintPreviewProps) {
  
  const handlePrint = () => {
    console.log("=========================================");
    console.log("[EVENT TRIGGERED] PRINT / EXPORT PDF BUTTON CLICKED!");
    console.log("Target Component: CauseListPrintPreview");
    console.log("Selected Date for list:", selectedDate);
    console.log("Cases count passed to print view:", cases.length);
    console.log("Type of window.print:", typeof window.print);
    console.log("Checking if window is inside iframe sandbox:", window !== window.parent);
    
    try {
      console.log("Attempting to call native window.print()...");
      window.print();
      console.log("Successfully executed native window.print().");
    } catch (error: any) {
      console.error("[PRINT ERROR] Caught exception during window.print():", error);
      console.log("Error details - name:", error.name, "| message:", error.message);
      
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast(
          "Direct printing is restricted inside the preview frame. Please click 'Open in New Tab' at the top right of your browser screen to print/export PDF flawlessly!",
          "error"
        );
      } else {
        alert("Direct printing is restricted inside the preview frame. Please open the application in a new tab using the icon in the top right to print/export PDF.");
      }
    }
    console.log("=========================================");
  };

  const parsedDate = parseDDMMYYYY(selectedDate) || new Date();
  const formattedDayName = parsedDate.toLocaleDateString('en-US', { weekday: 'long' });
  const formattedFullDate = parsedDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

  // Gather cases in custom or unspecified court types to avoid silent truncation
  const otherCourtsCases = cases.filter(c => !COURT_TYPES.includes(c.courtType as any));

  // Temporary diagnostic log as requested by user
  (() => {
    const renderedInStandard = COURT_TYPES.flatMap(ct => cases.filter(c => c.courtType === ct));
    const renderedInOther = otherCourtsCases;
    const allRendered = [...renderedInStandard, ...renderedInOther];
    const allRenderedIds = new Set(allRendered.map(c => c.id));
    const excludedCases = cases.filter(c => !allRenderedIds.has(c.id));

    console.log("=== DIAGNOSTIC REPORT: CAUSE LIST PRINT PREVIEW ===");
    console.log("TOTAL CASES RECEIVED IN DATA PROP (cases):", cases.length);
    console.log("TOTAL CASES RENDERED IN THE PRINT OUTPUT:", allRendered.length);
    console.log(`- Count in Standard Courts: ${renderedInStandard.length}`);
    console.log(`- Count in Other/Unspecified: ${renderedInOther.length}`);
    
    if (excludedCases.length > 0) {
      console.log("WARNING: SOME CASES WERE FILTERED OUT!");
      excludedCases.forEach((c, index) => {
        let condition = "Unknown";
        if (!c.courtType) {
          condition = "No courtType field present on case object";
        } else if (!COURT_TYPES.includes(c.courtType as any) && !otherCourtsCases.some(oc => oc.id === c.id)) {
          condition = "courtType is non-standard but was excluded from otherCourtsCases";
        }
        console.log(`[${index + 1}] Title: "${c.title}" | Number: "${c.caseNumber}" | Court Type: "${c.courtType}" | Status: "${c.status}" | Exclusion Reason: ${condition}`);
      });
    } else {
      console.log("SUCCESS: 0 cases were filtered out in CauseListPrintPreview itself. All input cases are mapped to standard or other categories!");
    }
    console.log("==================================================");
  })();

  return (
    <div 
      id="cause-list-print-preview-modal"
      className="fixed inset-0 z-[9999] flex flex-col bg-slate-900/80 backdrop-blur-sm p-4 md:p-8 overflow-y-auto"
    >
      {/* Dynamic print-only style overrides to guarantee flawless paper rendering */}
      <style>{`
        @media print {
          /* Hide all screen elements */
          body * {
            visibility: hidden !important;
          }
          /* Show only the printable container and its children */
          #print-document-sheet, #print-document-sheet * {
            visibility: visible !important;
          }
          /* Position printable container at the top left of the printed page */
          #print-document-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          /* Force standard light styling for print */
          .print-text-dark {
            color: #000000 !important;
          }
          .print-bg-light {
            background-color: #f1f5f9 !important;
          }
          .print-border-dark {
            border-color: #000000 !important;
          }
          /* Avoid page breaks inside rows */
          tr {
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Preview controls panel */}
      <div className="w-full max-w-4xl mx-auto mb-4 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xl no-print">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-amber-500 p-2 text-slate-950">
            <Scale size={20} />
          </div>
          <div>
            <h2 className="font-sans font-bold text-sm text-slate-50">Litigation Cause List Print Preview</h2>
            <p className="text-[11px] text-slate-400 font-mono">
              Professional Court Diary Format • Date: {selectedDate} ({formattedDayName})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-700 bg-transparent text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-xs font-semibold cursor-pointer"
          >
            Exit Preview
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 transition-colors text-xs font-bold cursor-pointer shadow"
          >
            <Printer size={14} />
            <span>Print / Export PDF</span>
          </button>
        </div>
      </div>

      {/* High contrast, high-fidelity standard printable document sheet */}
      <div 
        id="print-document-sheet"
        className="w-full max-w-4xl mx-auto bg-white text-black p-8 md:p-12 rounded-xl shadow-2xl border border-slate-100 font-serif"
      >
        {/* Document Header */}
        <div className="text-center space-y-2 border-b-2 border-slate-900 pb-6">
          <h1 className="text-2xl md:text-3xl font-extrabold uppercase tracking-tight text-black font-serif print-text-dark">
            {userDisplayName.includes('@') ? `OFFICE OF ${userDisplayName.toUpperCase()}` : `OFFICE OF ADVOCATE ${userDisplayName.toUpperCase()}`}
          </h1>
          <p className="text-xs md:text-sm font-sans tracking-wide text-slate-650 font-medium">
            Chambers: Suite 405, Court Chambers, Fort, Mumbai 400001 • Contact: 9820098200
          </p>
          <div className="mt-4 inline-block bg-slate-100 px-5 py-1.5 text-[11px] md:text-xs font-mono font-bold tracking-wider uppercase border border-slate-300 print-bg-light print-border-dark">
            CAUSE LIST FOR: {formattedDayName.toUpperCase()}, {formattedFullDate.toUpperCase()}
          </div>
        </div>

        {/* Document Body */}
        <div className="mt-8 space-y-8">
          {cases.length === 0 ? (
            <p className="text-center py-16 text-sm italic text-slate-500">
              No hearings or matters scheduled for this date.
            </p>
          ) : (
            <div className="space-y-8">
              {COURT_TYPES.map(courtType => {
                const casesInCourt = cases.filter(c => c.courtType === courtType);
                if (casesInCourt.length === 0) return null;
                
                return (
                  <div key={courtType} className="space-y-4">
                    <h3 className="font-sans font-extrabold text-sm border-b-2 border-black pb-1 uppercase tracking-wide text-black print-text-dark print-border-dark">
                      COURT BOUND: {courtType}
                    </h3>
                    
                    <table className="w-full text-xs text-left border-collapse font-serif">
                      <thead>
                        <tr className="border-b border-black font-bold text-[11px] print-border-dark">
                          <th className="py-2.5 w-10 text-center">S.No</th>
                          <th className="py-2.5 w-36">Case Number</th>
                          <th className="py-2.5 w-52">Parties / Counsel</th>
                          <th className="py-2.5 w-28">Stage of case</th>
                          <th className="py-2.5">Court Remarks / Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {casesInCourt.map((c, ix) => (
                          <tr key={c.id} className="align-top">
                            <td className="py-3 text-center font-mono font-semibold text-slate-500">
                              {ix + 1}
                            </td>
                            <td className="py-3 font-mono font-bold text-black print-text-dark">
                              {c.caseNumber}
                              <span className="block text-[10px] text-slate-500 font-sans font-normal mt-0.5">
                                {c.courtName}
                              </span>
                              {c.judgeName && c.judgeName.trim() !== '' && c.judgeName !== 'Not Assigned' && (
                                <span className="block text-[9.5px] text-slate-500 font-sans font-normal italic mt-0.5">
                                  Judge: {c.judgeName}
                                </span>
                              )}
                            </td>
                            <td className="py-3">
                              <span className="font-bold block text-black print-text-dark">{c.title}</span>
                              {c.clients && c.clients.length > 0 && (
                                <span className="block text-[10px] text-slate-500 font-sans mt-1">
                                  Client: {c.clients[0].name} ({c.clients[0].mobile || 'No Contact'})
                                </span>
                              )}
                            </td>
                            <td className="py-3">
                              <span className="font-semibold text-black print-text-dark">{c.stage}</span>
                            </td>
                            <td className="py-3 text-[11.5px] leading-relaxed text-slate-800 italic">
                              {c.remarks || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}

              {otherCourtsCases.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-sans font-extrabold text-sm border-b-2 border-black pb-1 uppercase tracking-wide text-black print-text-dark print-border-dark">
                    COURT BOUND: OTHER COURTS / UNSPECIFIED
                  </h3>
                  
                  <table className="w-full text-xs text-left border-collapse font-serif">
                    <thead>
                      <tr className="border-b border-black font-bold text-[11px] print-border-dark">
                        <th className="py-2.5 w-10 text-center">S.No</th>
                        <th className="py-2.5 w-36">Case Number</th>
                        <th className="py-2.5 w-52">Parties / Counsel</th>
                        <th className="py-2.5 w-28">Stage of case</th>
                        <th className="py-2.5">Court Remarks / Outcome</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {otherCourtsCases.map((c, ix) => (
                        <tr key={c.id} className="align-top">
                          <td className="py-3 text-center font-mono font-semibold text-slate-500">
                            {ix + 1}
                          </td>
                          <td className="py-3 font-mono font-bold text-black print-text-dark">
                            {c.caseNumber}
                            <span className="block text-[10px] text-slate-500 font-sans font-normal mt-0.5">
                              {c.courtName || 'No Court Venue'}
                            </span>
                            {c.judgeName && c.judgeName.trim() !== '' && c.judgeName !== 'Not Assigned' && (
                              <span className="block text-[9.5px] text-slate-500 font-sans font-normal italic mt-0.5">
                                Judge: {c.judgeName}
                              </span>
                            )}
                          </td>
                          <td className="py-3">
                            <span className="font-bold block text-black print-text-dark">{c.title}</span>
                            {c.clients && c.clients.length > 0 && (
                              <span className="block text-[10px] text-slate-500 font-sans mt-1">
                                Client: {c.clients[0].name} ({c.clients[0].mobile || 'No Contact'})
                              </span>
                            )}
                          </td>
                          <td className="py-3">
                            <span className="font-semibold text-black print-text-dark">{c.stage}</span>
                          </td>
                          <td className="py-3 text-[11.5px] leading-relaxed text-slate-800 italic">
                            {c.remarks || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Document Footer */}
        <div className="mt-16 pt-8 border-t border-slate-300 flex flex-col sm:flex-row sm:justify-between items-center gap-4 text-[11px] text-slate-500 font-sans print-border-dark">
          <p className="flex items-center gap-1">
            <span>Generated via</span>
            <span className="font-bold text-amber-600">Court Diary Pro</span>
            <span>Management System</span>
          </p>
          <p className="font-serif italic font-medium">
            Authorized Signature: _________________________
          </p>
        </div>
      </div>
    </div>
  );
}
