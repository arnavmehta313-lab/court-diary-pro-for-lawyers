import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  X, 
  Briefcase, 
  Eye, 
  Plus, 
  FolderOpen, 
  AlertCircle,
  Calendar,
  Building2,
  Trash2,
  Tag,
  Check,
  Sparkles,
  Copy,
  CheckCheck
} from 'lucide-react';
import { Case, CourtType, CaseCategory, CaseStatus, ClientInfo, isDateBeforeToday } from '../types';
import { COURT_TYPES, CASE_CATEGORIES } from '../data/mockData';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { writeBatch, doc, serverTimestamp, collection, getDocs, deleteDoc, collectionGroup } from 'firebase/firestore';
import InlineDateEdit from './InlineDateEdit';
import InlineJudgeEdit from './InlineJudgeEdit';
import InlineCourtEdit from './InlineCourtEdit';
import InlineStatusEdit from './InlineStatusEdit';
import InlineCourtNameEdit from './InlineCourtNameEdit';
import InlineCnrEdit from './InlineCnrEdit';

// Helper: Normalize date safely to DD-MM-YYYY
const normalizeToDDMMYYYY = (dateStr: any): string => {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  
  // Pattern 1: YYYY-MM-DD (e.g. 2026-06-01) -> convert to DD-MM-YYYY
  const matchYYYYMMDD = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchYYYYMMDD) {
    const year = matchYYYYMMDD[1];
    const month = matchYYYYMMDD[2];
    const day = matchYYYYMMDD[3];
    return `${day}-${month}-${year}`;
  }
  
  // Pattern 2: DD-MM-YYYY -> already correct, return it
  if (/^\d{2}-\d{2}-\d{4}$/.test(str)) {
    return str;
  }
  
  // Pattern 3: D-M-YYYY or DD-M-YYYY or similar -> pad to DD-MM-YYYY
  const matchDashed = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (matchDashed) {
    const day = matchDashed[1].padStart(2, '0');
    const month = matchDashed[2].padStart(2, '0');
    const year = matchDashed[3];
    return `${day}-${month}-${year}`;
  }
  
  // Pattern 4: DD/MM/YYYY
  const matchSlashed = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (matchSlashed) {
    const day = matchSlashed[1].padStart(2, '0');
    const month = matchSlashed[2].padStart(2, '0');
    const year = matchSlashed[3];
    return `${day}-${month}-${year}`;
  }

  // Fallback: try parsing with Date
  try {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${day}-${month}-${year}`;
    }
  } catch (err) {
    // Ignore and return empty
  }

  return '';
};

// Helper: Map type_name to the closest dropdown option
const mapCaseType = (typeName: any): string => {
  if (!typeName) return 'RCS (Regular Civil Suit)';
  const str = String(typeName).trim();
  const lower = str.toLowerCase();

  // Explicit mapping examples from user prompt
  if (lower === 'r.c.s.' || lower === 'rcs') return 'RCS (Regular Civil Suit)';
  if (lower === 's.c.c.' || lower === 'scc' || lower.includes('summary civil')) return 'Summary Civil Suit';
  if (lower === 'spl.c.s.' || lower === 'splcs' || lower.includes('special civil')) return 'Special Civil Suit';
  if (lower.includes('cri.appeal') || lower.includes('criminal appeal')) return 'Criminal Appeal';
  if (lower.includes('m.a.c.p.') || lower.includes('macp') || lower.includes('motor accident claim')) return 'Motor Accident Claim (MACT)';

  // Other granular matchers
  if (lower.includes('regular civil')) return 'RCS (Regular Civil Suit)';
  if (lower.includes('special civil')) return 'Special Civil Suit';
  if (lower.includes('summary civil')) return 'Summary Civil Suit';
  if (lower.includes('election')) return 'Election Petition';
  if (lower.includes('testamentary')) return 'Testamentary Case';
  if (lower.includes('probate')) return 'Probate Case';
  if (lower.includes('insolvency')) return 'Insolvency Petition';
  if (lower.includes('land acquisition')) return 'Land Acquisition Case';
  if (lower.includes('injunction')) return 'Injunction Suit';
  if (lower.includes('sessions')) return 'Sessions Case';
  if (lower.includes('cri.revision') || lower.includes('criminal revision')) return 'Criminal Revision';
  if (lower.includes('cri.misc') || lower.includes('criminal misc')) return 'Criminal Misc. Application';
  if (lower.includes('complaint')) return 'Complaint Case';
  if (lower.includes('summary case')) return 'Summary Case';
  if (lower.includes('warrant')) return 'Warrant Case';
  if (lower.includes('consumer complaint')) return 'Consumer Complaint';
  if (lower.includes('consumer appeal')) return 'Consumer Appeal';
  if (lower.includes('consumer revision')) return 'Consumer Revision';
  if (lower.includes('divorce')) return 'Divorce Petition';
  if (lower.includes('maintenance')) return 'Maintenance Application';
  if (lower.includes('custody')) return 'Custody Petition';
  if (lower.includes('adoption')) return 'Adoption Petition';
  if (lower.includes('domestic violence')) return 'Domestic Violence Case';
  if (lower.includes('hindu marriage')) return 'Hindu Marriage Petition';
  if (lower.includes('rent control') || lower.includes('rcc')) return 'Rent Control Case (RCC)';
  if (lower.includes('eviction')) return 'Eviction Petition';
  if (lower.includes('revenue appeal')) return 'Revenue Appeal';
  if (lower.includes('tenancy')) return 'Tenancy Dispute';
  if (lower.includes('drt')) return 'DRT Case (Debt Recovery Tribunal)';
  if (lower.includes('drat')) return 'DRAT Appeal';
  if (lower.includes('labour')) return 'Labour Court Case';
  if (lower.includes('industrial')) return 'Industrial Dispute';
  if (lower.includes('income tax')) return 'Income Tax Appeal';
  if (lower.includes('gst')) return 'GST Appeal';
  if (lower.includes('custom') || lower.includes('excise')) return 'Custom / Excise Appeal';
  if (lower.includes('writ petition (civil)') || (lower.includes('writ') && lower.includes('civil'))) return 'Writ Petition (Civil)';
  if (lower.includes('writ petition (criminal)') || (lower.includes('writ') && lower.includes('criminal'))) return 'Writ Petition (Criminal)';
  if (lower.includes('pil') || lower.includes('public interest')) return 'PIL (Public Interest Litigation)';
  if (lower.includes('constitutional')) return 'Constitutional Petition';
  if (lower.includes('execution')) return 'Execution Petition';
  if (lower.includes('arbitration')) return 'Arbitration Case';
  if (lower.includes('misc. civil') || lower.includes('misc civil')) return 'Misc. Civil Application';
  if (lower.includes('misc. criminal') || lower.includes('misc criminal')) return 'Misc. Criminal Application';
  if (lower.includes('contempt')) return 'Contempt Petition';

  // Fallbacks
  if (lower.includes('appeal')) return 'Criminal Appeal';
  if (lower.includes('revision')) return 'Criminal Revision';
  if (lower.includes('suit')) return 'RCS (Regular Civil Suit)';

  return 'RCS (Regular Civil Suit)';
};

// Helper: Map establishment_name and court_no_desg_name to closest dropdown options
const mapCourtForum = (establishment: any, desg: any): string => {
  const estLower = String(establishment || '').toLowerCase();
  const desgLower = String(desg || '').toLowerCase();
  const combined = `${estLower} ${desgLower}`;

  if (combined.includes('supreme court')) return 'Supreme Court of India';
  if (combined.includes('high court bench')) return 'High Court Bench';
  if (combined.includes('high court')) return 'High Court';
  
  if (combined.includes('district court') || combined.includes('district & sessions')) return 'District Court';
  if (combined.includes('civil judge senior') || combined.includes('sr. division') || combined.includes('senior division')) return 'Civil Judge (Senior Division)';
  if (combined.includes('civil judge junior') || combined.includes('jr. division') || combined.includes('junior division')) return 'Civil Judge (Junior Division)';
  if (combined.includes('chief judicial magistrate') || combined.includes('cjm')) return 'Chief Judicial Magistrate (CJM)';
  if (combined.includes('judicial magistrate first class') || combined.includes('jmfc')) return 'Judicial Magistrate First Class (JMFC)';
  if (combined.includes('additional district judge') || combined.includes('adj')) return 'Additional District Judge';
  if (combined.includes('additional sessions judge') || combined.includes('asj')) return 'Additional Sessions Judge';
  if (combined.includes('metropolitan magistrate') || combined.includes(' m.m.')) return 'Metropolitan Magistrate';
  
  if (combined.includes('collector') || combined.includes('district magistrate') || combined.includes(' d.m.')) return 'Collector / District Magistrate';
  if (combined.includes('sub-divisional magistrate') || combined.includes('sdm')) return 'Sub-Divisional Magistrate (SDM)';
  if (combined.includes('tehsildar')) return 'Tehsildar';
  if (combined.includes('naib tehsildar')) return 'Naib Tehsildar';
  if (combined.includes('revenue tribunal')) return 'Revenue Tribunal';
  if (combined.includes('board of revenue')) return 'Board of Revenue';
  
  if (combined.includes('rent controller')) return 'Rent Controller';
  if (combined.includes('rent control tribunal')) return 'Rent Control Tribunal';
  if (combined.includes('additional rent controller')) return 'Additional Rent Controller';
  
  if (combined.includes('debt recovery tribunal') || combined.includes('drt')) return 'Debt Recovery Tribunal (DRT)';
  if (combined.includes('debt recovery appellate') || combined.includes('drat')) return 'Debt Recovery Appellate Tribunal (DRAT)';
  if (combined.includes('nclt') || combined.includes('national company law tribunal')) return 'National Company Law Tribunal (NCLT)';
  if (combined.includes('nclat') || combined.includes('national company law appellate')) return 'National Company Law Appellate Tribunal (NCLAT)';
  if (combined.includes('itat') || combined.includes('income tax appellate')) return 'Income Tax Appellate Tribunal (ITAT)';
  if (combined.includes('gst appellate authority')) return 'GST Appellate Authority';
  if (combined.includes('cestat') || combined.includes('customs excise')) return 'Customs Excise & Service Tax Appellate Tribunal (CESTAT)';
  if (combined.includes('ncdrc') || combined.includes('national consumer disputes')) return 'National Consumer Disputes Redressal Commission (NCDRC)';
  if (combined.includes('scdrc') || combined.includes('state consumer disputes')) return 'State Consumer Disputes Redressal Commission (SCDRC)';
  if (combined.includes('dcdrc') || combined.includes('district consumer disputes')) return 'District Consumer Disputes Redressal Commission (DCDRC)';
  if (combined.includes('mact') || combined.includes('motor accident claim')) return 'Motor Accident Claims Tribunal (MACT)';
  if (combined.includes('labour court')) return 'Labour Court';
  if (combined.includes('industrial tribunal')) return 'Industrial Tribunal';
  if (combined.includes('central administrative tribunal') || combined.includes('cat')) return 'Central Administrative Tribunal (CAT)';
  if (combined.includes('armed forces')) return 'Armed Forces Tribunal';
  if (combined.includes('tdsat') || combined.includes('telecom disputes')) return 'Telecom Disputes Settlement Appellate Tribunal (TDSAT)';
  if (combined.includes('rera')) return 'Real Estate Regulatory Authority (RERA)';
  if (combined.includes('appellate tribunal for rera')) return 'Appellate Tribunal for RERA';
  
  if (combined.includes('commissioner (appeals) — income tax') || (combined.includes('commissioner') && combined.includes('income tax'))) return 'Commissioner (Appeals) — Income Tax';
  if (combined.includes('commissioner (appeals) — customs') || (combined.includes('commissioner') && (combined.includes('customs') || combined.includes('gst')))) return 'Commissioner (Appeals) — Customs/GST';
  if (combined.includes('commissioner of police')) return 'Commissioner of Police';
  if (combined.includes('rta') || combined.includes('regional transport')) return 'Regional Transport Authority (RTA)';
  if (combined.includes('charity')) return 'Charity Commissioner';
  if (combined.includes('endowments')) return 'Endowments Commissioner';
  if (combined.includes('co-operative court')) return 'Co-operative Court';
  if (combined.includes('co-operative appellate')) return 'Co-operative Appellate Court';

  if (combined.includes('tribunal')) return 'Revenue Tribunal';
  if (combined.includes('court')) return 'District Court';
  if (combined.includes('commission')) return 'District Consumer Disputes Redressal Commission (DCDRC)';

  return 'District Court';
};

export const AI_STUDIO_PROMPT = `You are an expert AI parser for Court Diary Pro.
Your task is to parse raw text containing legal case listings (e.g., cause lists, emails, PDFs, notes, daily listings) and output a clean, valid, standard JSON array that matches the following schema for each case object.

JSON Keys to use:
- "partyNamePetitioner": The petitioner or plaintiff name.
- "partyNameRespondent": The respondent or defendant name.
- "caseNumber": The official court case number (e.g. "R.C.S. 143/2026", "Spl.C.S. 45/2024").
- "cnrNumber": 16-character alphanumeric Unique Case Record Number (CNR), if present.
- "caseType": Case type abbreviation or designation (e.g., "R.C.S.", "Spl.C.S.", "M.A.C.P.", "CRI.APPEAL").
- "courtForum": The specific court, judge, or forum name (e.g. "Civil Judge Junior Division", "High Court").
- "previousDate": Previous hearing date in "DD-MM-YYYY" or "YYYY-MM-DD" format.
- "nextDate": Next scheduled hearing date in "DD-MM-YYYY" or "YYYY-MM-DD" format.
- "stageOfCase": Current stage of case (e.g. "Appearance", "Evidence", "Arguments", "Judgment").
- "remarks": Any summary of proceedings or brief client/court notes.
- "status": Either "Active" or "Disposed".
- "year": Registration year of the case (e.g. 2026).

IMPORTANT FORMATTING RULES:
1. Return ONLY a valid JSON array. Do not include any explanation, markdown code blocks (such as \`\`\`json), or conversational text.
2. Ensure every date is formatted as DD-MM-YYYY.
3. If any field is not found in the raw text, use an empty string "" (or 2026 for year).
4. Do not use generic placeholders like "Unnamed Case" or "UNSPECIFIED".
5. If the raw data is completely silent on a field, use "".

Here is the raw text to parse:
`;

interface AiImportGuideModalProps {
  onClose: () => void;
}

export function AiImportGuideModal({ onClose }: AiImportGuideModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(AI_STUDIO_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="ai-import-guide-modal">
      <div className="bg-surface rounded-xl shadow-xl max-w-2xl w-full border border-slate-100 overflow-hidden transform transition-all flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2.5">
            <div className="bg-amber-100 p-2 rounded-lg text-amber-800">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-950">Generate with AI</h3>
              <p className="text-xs text-slate-500 mt-0.5">Use Google AI Studio or Gemini to convert raw text into importable cases</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
            <p>
              Court Diary Pro supports bulk-importing case listings using structured JSON. If your case details are in raw format (like emails, cause list pages, word documents, or message logs), you can use Gemini or Google AI Studio to turn them into clean JSON instantly.
            </p>
            <h4 className="font-bold text-slate-950 mt-4">Instructions:</h4>
            <ol className="list-decimal pl-4 space-y-1.5">
              <li>
                Click <strong className="text-slate-950">Copy Prompt</strong> below to copy the system parsing instructions.
              </li>
              <li>
                Paste the prompt into <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:underline font-semibold">Google AI Studio</a> or <a href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:underline font-semibold">Gemini</a>.
              </li>
              <li>
                Paste your raw case list text or tables directly after the prompt and hit send.
              </li>
              <li>
                Copy the JSON array response, save it as a <code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600 font-mono text-[10.5px]">.json</code> file, and import it using our <strong className="text-slate-950">Import Cases (JSON)</strong> button!
              </li>
            </ol>
          </div>

          {/* System Prompt Code Box */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">AI Parser Prompt</span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/40 transition-all cursor-pointer"
              >
                {copied ? <CheckCheck size={14} className="text-emerald-600 text-emerald-600" /> : <Copy size={14} />}
                <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-150 rounded-lg p-3 max-h-48 overflow-y-auto font-mono text-[10.5px] text-slate-600 whitespace-pre-wrap select-all leading-relaxed">
              {AI_STUDIO_PROMPT}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-ink-900 hover:bg-ink-800 rounded-lg cursor-pointer transition-all"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
}

interface CasesViewProps {
  cases: Case[];
  filterType: string;
  setFilterType: (filter: string) => void;
  onSelectCase: (c: Case) => void;
  onAddNewCase: () => void;
  onDeleteCase: (caseId: string) => void;
  onUpdateCase: (updatedCase: Case) => void;
}

export default function CasesView({ 
  cases, 
  filterType, 
  setFilterType, 
  onSelectCase, 
  onAddNewCase,
  onDeleteCase,
  onUpdateCase
}: CasesViewProps) {
  const TODAY = '2026-06-12';
  
  // States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourtType, setSelectedCourtType] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Import states
  const [isImporting, setIsImporting] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [importedCount, setImportedCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importResult, setImportResult] = useState<{ processed: number; imported: number; skipped: number } | null>(null);

  // Custom Confirmation States to bypass sandboxed iFrame window.confirm blocks
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isWipingInProgress, setIsWipingInProgress] = useState(false);
  const [showAiGuide, setShowAiGuide] = useState(false);
  const [deleteConfirmCaseId, setDeleteConfirmCaseId] = useState<string | null>(null);

  const handleClearAllCaseData = () => {
    console.log("[Wipe Button Clicked] handleClearAllCaseData has been triggered.");
    setShowClearConfirm(true);
  };

  const executeClearAllCaseData = async () => {
    setShowClearConfirm(false);
    setIsWipingInProgress(true);
    console.log("=== STARTING ONE-TIME MANUAL ADMIN CLEANUP (CONFIRMED) ===");
    try {
      // a. Get a list of ALL user IDs in the database (from the users collection)
      let userIds: string[] = [];
      try {
        const usersCol = collection(db, 'users');
        const usersSnap = await getDocs(usersCol);
        userIds = usersSnap.docs.map(uDoc => uDoc.id);
        console.log(`[Wipe Discovery] Found ${usersSnap.size} user documents in /users.`);
      } catch (usersErr: any) {
        console.warn("[Wipe Discovery Warning] Could not list /users collection:", usersErr.message);
      }

      // Ensure the currently logged-in user is at least included
      const currentUid = auth.currentUser?.uid;
      if (currentUid && !userIds.includes(currentUid)) {
        userIds.push(currentUid);
      }

      console.log(`[Wipe Process] List of user IDs to process:`, userIds);

      // b. For each user ID:
      for (const userId of userIds) {
        // - Get a reference to users/{userId}/cases
        const casesCol = collection(db, 'users', userId, 'cases');

        // - Fetch ALL documents in that subcollection using getDocs()
        const casesSnap = await getDocs(casesCol);

        // - Log to console: "Found X cases for user {userId}"
        console.log(`Found ${casesSnap.size} cases for user ${userId}`);

        // Helper function to delete a case and its hearing histories concurrently
        const deleteCaseAndHistory = async (caseDoc: any) => {
          const caseId = caseDoc.id;

          // First, let's try to delete nested hearingHistory subcollection documents, individually but in parallel.
          try {
            const histCol = collection(db, 'users', userId, 'cases', caseId, 'hearingHistory');
            const histSnap = await getDocs(histCol);
            const historyDeletePromises = histSnap.docs.map(async (hDoc) => {
              try {
                await deleteDoc(hDoc.ref);
                console.log(`Deleted history document ${hDoc.id} for case ${caseId}`);
              } catch (hErr: any) {
                console.error(`Failed to delete history document ${hDoc.id} under case ${caseId}:`, hErr.message || hErr);
              }
            });
            await Promise.all(historyDeletePromises);
          } catch (histErr: any) {
            console.warn(`Could not fetch hearingHistory subcollection for case ${caseId}:`, histErr.message || histErr);
          }

          // Then call deleteDoc() on the case document individually
          try {
            await deleteDoc(caseDoc.ref);
            // - Log to console: "Deleted case {docId}"
            console.log(`Deleted case ${caseId}`);
          } catch (delErr: any) {
            console.error(`Failed to delete case ${caseId} under user ${userId}:`, delErr.message || delErr);
          }
        };

        // Run case and history deletions concurrently
        const caseDeletePromises = casesSnap.docs.map(caseDoc => deleteCaseAndHistory(caseDoc));
        await Promise.all(caseDeletePromises);

        // Also clean up user's communication logs concurrently so notification lists don't refer to deleted cases
        try {
          const logsCol = collection(db, 'users', userId, 'logs');
          const logsSnap = await getDocs(logsCol);
          const logDeletePromises = logsSnap.docs.map(async (lDoc) => {
            try {
              await deleteDoc(lDoc.ref);
              console.log(`Deleted log ${lDoc.id} for user ${userId}`);
            } catch (lErr: any) {
              console.error(`Failed to delete log document ${lDoc.id} for user ${userId}:`, lErr.message || lErr);
            }
          });
          await Promise.all(logDeletePromises);
        } catch (logsErr: any) {
          console.warn(`Could not clear logs for user ${userId}:`, logsErr.message || logsErr);
        }

        // Explicitly block auto-seeding flags
        localStorage.setItem(`seeded_cases_${userId}`, 'true');
        localStorage.setItem(`seeded_logs_${userId}`, 'true');
      }

      // c. After ALL deletions complete, fetch the cases collection AGAIN for every user
      let verificationRemainingCount = 0;
      for (const userId of userIds) {
        try {
          const verifyCol = collection(db, 'users', userId, 'cases');
          const verifySnap = await getDocs(verifyCol);
          verificationRemainingCount += verifySnap.size;
        } catch (verifyErr: any) {
          console.error(`Verification fetch failed for user ${userId}:`, verifyErr.message || verifyErr);
        }
      }

      // d. Log to console: "Verification: X cases remain after deletion"
      console.log(`Verification: ${verificationRemainingCount} cases remain after deletion`);

      // e. If X is 0, show notification: "All case data cleared successfully"
      // f. If X is NOT 0, show notification: "Deletion incomplete — X cases remain. Check console for errors."
      if (verificationRemainingCount === 0) {
        if (typeof window !== 'undefined' && (window as any).showAppToast) {
          (window as any).showAppToast("All case data cleared successfully", "success");
        } else {
          alert("All case data cleared successfully");
        }
      } else {
        const remainingMsg = `Deletion incomplete — ${verificationRemainingCount} cases remain. Check console for errors.`;
        if (typeof window !== 'undefined' && (window as any).showAppToast) {
          (window as any).showAppToast(remainingMsg, "error");
        } else {
          alert(remainingMsg);
        }
      }

    } catch (err: any) {
      console.error("[Clear All Case Data Failure]:", err);
      const errMsg = `Deletion incomplete — Error occurred. Check console for errors. Description: ${err.message || err}`;
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast(errMsg, "error");
      } else {
        alert(errMsg);
      }
    } finally {
      setIsWipingInProgress(false);
    }
  };

  const startImport = async (records: any[]) => {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast('Authentication required: please log in to import cases.', 'error');
      } else {
        alert('Authentication required: please log in to import cases.');
      }
      return;
    }

    // DIAGNOSTIC LOGS FOR STEP 1
    console.log("=== BEGINNING IMPORT DIAGNOSTICS ===");
    console.log("Raw parsed JSON (first 3 records):", JSON.stringify(records.slice(0, 3), null, 2));
    if (records.length > 0) {
      const keys = Object.keys(records[0]);
      console.log("First record field keys:", keys);
      
      const usesCleanNames = keys.includes('caseNumber') || keys.includes('caseType') || keys.includes('partyNamePetitioner');
      console.log(`Is import reading correct cleaned field names directly (caseNumber etc.)? ${usesCleanNames ? "YES" : "NO, fallback human-readable mapping needed"}`);
    }
    console.log("====================================");

    setTotalRecords(records.length);
    setImportedCount(0);
    setSkippedCount(0);
    setIsImporting(true);
    setShowImportModal(true);

    let currentSkippedCount = 0;
    const casesToImport: Case[] = [];

    // Helper to get a field safely with warning if missing (STEP 3)
    const getField = (record: any, camelKey: string, humanKey: string, index: number, recordIdField: string): string => {
      let val = record[camelKey];
      if (val === undefined || val === null || String(val).trim() === '') {
        val = record[humanKey];
      }

      if (val === undefined || val === null || String(val).trim() === '') {
        console.warn(`[Import Warning] Field "${camelKey}" (tried alternate "${humanKey}") is missing/undefined in record at index ${index} (CINO/Identifier: ${recordIdField})`);
        return '';
      }
      return String(val).trim();
    };

    let recordIndex = 0;
    for (const record of records) {
      const identifier = record.cino || record.caseNumber || `Index ${recordIndex}`;
      const pet = getField(record, 'partyNamePetitioner', 'Petitioner', recordIndex, identifier);
      const res = getField(record, 'partyNameRespondent', 'Respondent', recordIndex, identifier);
      
      // Skip if partyNamePetitioner or partyNameRespondent equals "XXXXXXX"
      if (pet === 'XXXXXXX' || res === 'XXXXXXX' || pet.toUpperCase() === 'XXXXXXX' || res.toUpperCase() === 'XXXXXXX') {
        currentSkippedCount++;
        recordIndex++;
        continue;
      }

      // Read remaining fields exactly
      const cnrNumber = getField(record, 'cnrNumber', 'cino', recordIndex, identifier);
      const caseNumber = getField(record, 'caseNumber', 'Case Number', recordIndex, identifier);
      const caseType = getField(record, 'caseType', 'Case Type', recordIndex, identifier);
      const courtForum = getField(record, 'courtForum', 'Court/Forum', recordIndex, identifier);
      const previousDate = getField(record, 'previousDate', 'Previous Date', recordIndex, identifier);
      const nextDate = getField(record, 'nextDate', 'Next Date', recordIndex, identifier);
      const prevDateNorm = normalizeToDDMMYYYY(previousDate) || '';
      const nextDateNorm = normalizeToDDMMYYYY(nextDate) || '';
      const stageOfCase = getField(record, 'stageOfCase', 'Stage of Case', recordIndex, identifier);
      const remarks = getField(record, 'remarks', 'Remarks', recordIndex, identifier);
      const rawStatus = getField(record, 'status', 'Status', recordIndex, identifier);
      const dateOfDecision = getField(record, 'dateOfDecision', 'Date of Decision', recordIndex, identifier);
      const decisionDateAny = record.date_of_decision || record.decisionDate || dateOfDecision;

      const normalizedStatusText = rawStatus.toLowerCase().trim();
      const statusTextIndicatesDisposed = [
        'disposed', 'disposed of', 'decided', 'closed', 'case disposed',
        'd/o', 'dismissed', 'allowed', 'withdrawn and disposed'
      ].some(indicator => normalizedStatusText.includes(indicator));

      const importedStatus = (statusTextIndicatesDisposed || !!decisionDateAny) ? 'Disposed' : 'Active';

      // Generate a unique ID
      const newId = 'case-imported-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);

      // Build Case record without default placeholders "Unnamed Case" or "UNSPECIFIED"
      const c: Case = {
        id: newId,
        title: pet && res ? `${pet} Vs ${res}` : (pet || res || ''),
        petitioner: pet || '',
        respondent: res || '',
        caseNumber: caseNumber ? caseNumber.toUpperCase() : '',
        cnrNumber: cnrNumber || '',
        year: Number(record.year || record.reg_year) || 2026,
        courtName: courtForum || '',
        courtType: mapCourtForum(courtForum, ''),
        category: mapCaseType(caseType),
        clients: [
          {
            id: 'client-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
            name: pet || '',
            mobile: '',
            altMobile: '',
            email: '',
            address: ''
          }
        ],
        advocateNotes: remarks ? `Remarks: ${remarks}` : '',
        status: importedStatus,
        previousDate: prevDateNorm,
        nextDate: nextDateNorm,
        stage: stageOfCase || '',
        remarks: remarks || '',
        internalNotes: '',
        hearingHistory: [],
        documents: [],
        ...(decisionDateAny ? { 
          decisionDate: normalizeToDDMMYYYY(decisionDateAny),
          dateOfDecision: normalizeToDDMMYYYY(decisionDateAny),
          date_of_decision: normalizeToDDMMYYYY(decisionDateAny),
          disposedDate: normalizeToDDMMYYYY(decisionDateAny)
        } : {})
      };

      casesToImport.push(c);
      recordIndex++;
    }

    const BATCH_SIZE = 100;
    const totalToImport = casesToImport.length;
    let currentImportedCount = 0;

    try {
      for (let i = 0; i < totalToImport; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = casesToImport.slice(i, i + BATCH_SIZE);

        for (const caseItem of chunk) {
          // STEP 1 - LOG 2: immediately before writen to firestore
          const petitionerVal = caseItem.clients[0]?.name || '';
          const vsIdx = caseItem.title.toLowerCase().indexOf(' vs ');
          const respondentVal = vsIdx !== -1 ? caseItem.title.substring(vsIdx + 4).trim() : '';
          console.log(`[Diagnostic Log 2] Writing to Firestore:\n  ID: ${caseItem.id}\n  partyNamePetitioner: "${petitionerVal}"\n  partyNameRespondent: "${respondentVal}"\n  Title: "${caseItem.title}"`);

          const docRef = doc(db, 'users', userId, 'cases', caseItem.id);
          batch.set(docRef, {
            ...caseItem,
            userId: userId,
            createdAt: serverTimestamp()
          });
        }

        await batch.commit();
        currentImportedCount += chunk.length;
        
        setImportedCount(currentImportedCount);
        setSkippedCount(currentSkippedCount);
      }

      setImportResult({
        processed: records.length,
        imported: currentImportedCount,
        skipped: currentSkippedCount
      });
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast(`${currentImportedCount} cases imported successfully, ${currentSkippedCount} skipped`, 'success');
      }
    } catch (error: any) {
      console.error('Bulk Import failed:', error);
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/cases`);
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast('Import failed due to a database error', 'error');
      } else {
        alert('Bulk import process halted due to database error: ' + error.message);
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const jsonData = JSON.parse(event.target?.result as string);
        
        // STEP 1 - LOG 1: raw content of the first 5 records unmodified
        console.log("=== STEP 1 - RAW IMPORTED RECORDS (FIRST 5) ===");
        if (Array.isArray(jsonData)) {
          console.log(JSON.stringify(jsonData.slice(0, 5), null, 2));
        } else {
          console.log("Parsed JSON root is not an array:", jsonData);
        }
        console.log("=============================================");

        if (!Array.isArray(jsonData)) {
          if (typeof window !== 'undefined' && (window as any).showAppToast) {
            (window as any).showAppToast('Invalid file format: JSON must be an array of case objects.', 'error');
          } else {
            alert('Invalid file format: JSON must be an array of case objects.');
          }
          return;
        }
        await startImport(jsonData);
      } catch (err: any) {
        if (typeof window !== 'undefined' && (window as any).showAppToast) {
          (window as any).showAppToast('Failed to parse JSON file', 'error');
        } else {
          alert('Failed to parse JSON file: ' + err.message);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Status mapping colors
  const statusColors: Record<CaseStatus, string> = {
    Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Disposed: 'bg-slate-100 text-slate-700 border-slate-200',
    Stayed: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    Settled: 'bg-amber-100 text-amber-800 border-amber-200',
    Withdrawn: 'bg-rose-100 text-rose-800 border-rose-200'
  };

  // Stage mapping colors (for aesthetic matching - From Section 15: green for evidence, blue arguments, etc.)
  const getStageColor = (stage: string) => {
    const s = stage.toLowerCase();
    if (s.includes('evidence') || s.includes('cross')) return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    if (s.includes('argument') || s.includes('hearing')) return 'bg-blue-50 text-blue-700 border-blue-100';
    if (s.includes('order') || s.includes('judgment')) return 'bg-orange-50 text-orange-700 border-orange-100';
    if (s.includes('filing') || s.includes('appearance')) return 'bg-purple-50 text-purple-700 border-purple-100';
    if (s.includes('settle')) return 'bg-teal-50 text-teal-700 border-teal-100';
    if (s.includes('disposed')) return 'bg-slate-50 text-slate-600 border-slate-100';
    return 'bg-amber-50 text-amber-700 border-amber-100'; // Default stage color
  };

  // Reset filters
  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCourtType('');
    setSelectedCategory('');
    setSelectedStatus('');
    setDateRangeStart('');
    setDateRangeEnd('');
    setFilterType('all');
  };

  // Filtered cases
  const filteredCases = useMemo(() => {
    return cases.filter(c => {
      // 1. General search
      const query = searchTerm.toLowerCase();
      const matchSearch = 
        c.title.toLowerCase().includes(query) ||
        c.caseNumber.toLowerCase().includes(query) ||
        c.courtName.toLowerCase().includes(query) ||
        c.stage.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query) ||
        c.clients.some(client => 
          client.name.toLowerCase().includes(query) || 
          client.mobile.includes(query) ||
          client.email.toLowerCase().includes(query)
        );

      if (!matchSearch) return false;

      // 2. Sidebar Quick filters
      if (filterType === 'overdue') {
        const isPast = isDateBeforeToday(c.nextDate) && c.status === 'Active';
        if (!isPast) return false;
      } else if (filterType === 'disposed') {
        if (!c.status.startsWith('Disposed')) return false;
      } else if (filterType === 'active') {
        if (c.status !== 'Active') return false;
      }

      // 3. Court Type filter
      if (selectedCourtType && c.courtType !== selectedCourtType) return false;

      // 4. Category filter
      if (selectedCategory && c.category !== selectedCategory) return false;

      // 5. Status filter
      if (selectedStatus) {
        if (selectedStatus === 'Disposed') {
          if (!c.status.startsWith('Disposed')) return false;
        } else if (c.status !== selectedStatus) {
          return false;
        }
      }

      // 6. Date range
      if (dateRangeStart && c.nextDate < dateRangeStart) return false;
      if (dateRangeEnd && c.nextDate > dateRangeEnd) return false;

      return true;
    });
  }, [cases, searchTerm, filterType, selectedCourtType, selectedCategory, selectedStatus, dateRangeStart, dateRangeEnd]);

  return (
    <div className="space-y-6" id="cases-view-root">
      {/* Top Title Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight">
            Case Directory
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Browse, search and modify advocate case diaries and previous date trails ({filteredCases.length} loaded)
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Hidden File Input */}
          <input
            type="file"
            id="bulk-import-file-input"
            accept=".json"
            style={{ position: 'absolute', width: 0, height: 0, opacity: 0, overflow: 'hidden', pointerEvents: 'none' }}
            onChange={handleFileChange}
          />
          <button
            id="cases-wipe-all-btn"
            onClick={handleClearAllCaseData}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-4 py-2.5 text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Trash2 size={16} className="text-rose-500" />
            <span>Clear All Case Data</span>
          </button>

          <button
            id="cases-import-json-btn"
            onClick={() => document.getElementById('bulk-import-file-input')?.click()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-surface hover:bg-slate-50 text-slate-700 px-4 py-2.5 text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <FolderOpen size={16} />
            <span>Import Cases (JSON)</span>
          </button>

          <button
            id="cases-generate-ai-btn"
            onClick={() => setShowAiGuide(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-surface hover:bg-slate-50 text-slate-700 px-4 py-2.5 text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Sparkles size={16} className="text-amber-500" />
            <span>Guide for Importing Cases</span>
          </button>

          <button
            id="cases-add-new-btn"
            onClick={onAddNewCase}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-ink-900 hover:bg-ink-800 text-slate-50 px-4 py-2.5 text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Plus size={16} />
            <span>Add New Case</span>
          </button>
        </div>
      </div>

      {/* Tabs & Search controls */}
      <div className="bg-surface rounded-xl border border-slate-100 shadow-sm p-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Quick Filters Tab Buttons */}
          <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg self-start">
            {[
              { id: 'all', label: 'All Cases' },
              { id: 'active', label: 'Active' },
              { id: 'overdue', label: 'Overdue updates' },
              { id: 'disposed', label: 'Archived / Disposed' }
            ].map(tab => (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setFilterType(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  filterType === tab.id 
                    ? 'bg-surface text-slate-900 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box and Filter Controls */}
          <div className="flex items-center gap-2 w-full lg:max-w-md">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Search size={16} />
              </span>
              <input
                type="text"
                id="case-global-search"
                placeholder="Search party, case No, keyword, client..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 bg-slate-50/50"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              id="toggle-filters-btn"
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-all ${
                showFilters || selectedCourtType || selectedCategory || selectedStatus || dateRangeStart || dateRangeEnd
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-surface text-slate-700 hover:bg-slate-50/80'
              }`}
            >
              <Filter size={14} />
              <span className="hidden sm:inline">Filters</span>
            </button>
          </div>
        </div>

        {/* Expandable Advanced Filters Panel */}
        {showFilters && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 p-4 bg-slate-50 rounded-lg border border-slate-100 transition-all">
            {/* Court Type */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Court Type</label>
              <select
                id="filter-court-type"
                value={selectedCourtType}
                onChange={(e) => setSelectedCourtType(e.target.value)}
                className="w-full p-2 text-xs bg-surface rounded-md border border-slate-200 focus:ring-1 focus:ring-amber-500"
              >
                <option value="">All Courts</option>
                {COURT_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Category */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Category</label>
              <select
                id="filter-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full p-2 text-xs bg-surface rounded-md border border-slate-200 focus:ring-1 focus:ring-amber-500"
              >
                <option value="">All Categories</option>
                {CASE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Status */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Status</label>
              <select
                id="filter-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full p-2 text-xs bg-surface rounded-md border border-slate-200 focus:ring-1 focus:ring-amber-500"
              >
                <option value="">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Disposed">Disposed</option>
                <option value="Stayed">Stayed</option>
                <option value="Settled">Settled</option>
                <option value="Withdrawn">Withdrawn</option>
              </select>
            </div>

            {/* Next Date Start */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide font-mono">Next Date From</label>
              <input
                type="date"
                id="filter-date-from"
                value={dateRangeStart}
                onChange={(e) => setDateRangeStart(e.target.value)}
                className="w-full p-2 text-xs bg-surface rounded-md border border-slate-200 focus:ring-1 focus:ring-amber-500"
              />
            </div>

            {/* Next Date End */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide font-mono">Next Date To</label>
              <input
                type="date"
                id="filter-date-to"
                value={dateRangeEnd}
                onChange={(e) => setDateRangeEnd(e.target.value)}
                className="w-full p-2 text-xs bg-surface rounded-md border border-slate-200 focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
              <button
                id="reset-filters-btn"
                onClick={resetFilters}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline p-1"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Case records list / Table */}
      <div className="bg-surface rounded-xl border border-slate-100 shadow-sm overflow-hidden" id="cases-list-container">
        {cases.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center text-slate-400">
            <Briefcase size={54} className="text-slate-200 mb-4 animate-pulse" />
            <h3 className="font-sans font-bold text-slate-950 text-base">Your Case Directory is Empty</h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1 mx-auto leading-relaxed">
              Start building your legal office workspace by adding your first active case. Track dates, courts, and clients seamlessly.
            </p>
            <button
              id="empty-state-add-case-btn"
              onClick={onAddNewCase}
              className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-ink-900 hover:bg-ink-800 text-white px-5 py-2.5 text-xs font-semibold shadow-md transition-all cursor-pointer animate-in fade-in zoom-in-95 duration-200"
            >
              <Plus size={14} />
              Add Your First Case
            </button>
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center text-slate-400">
            <FolderOpen size={48} className="text-slate-200 mb-3" />
            <p className="font-medium text-slate-600 text-sm">No cases found matches your criteria</p>
            <p className="text-xs text-slate-400 mt-1">Try to clear filters, use different search terms, or add a new case.</p>
            <button
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  <th className="py-3 px-4 w-12 text-center">S.No</th>
                  <th className="py-3 px-3">Case Title & Number</th>
                  <th className="py-3 px-3">Court / Jurisdiction</th>
                  <th className="py-3 px-3">Primary Client Contacts</th>
                  <th className="py-3 px-3">Next Date / Stage</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredCases.map((c, index) => {
                  const isOverdue = c.status === 'Active' && isDateBeforeToday(c.nextDate);
                  return (
                    <tr 
                      key={c.id} 
                      id={`case-row-${c.id}`}
                      onClick={() => onSelectCase(c)}
                      className={`hover:bg-amber-50/10 cursor-pointer transition-colors ${
                        isOverdue ? 'bg-rose-50/10 animate-[pulse_3s_infinite]' : ''
                      }`}
                    >
                      {/* S.No */}
                      <td className="py-4 px-4 text-center font-mono font-semibold text-slate-400">
                        {index + 1}
                      </td>

                      {/* Title & Number */}
                      <td className="py-4 px-3 max-w-[280px]">
                        <div className="space-y-0.5">
                          <h4 className="font-sans font-bold text-slate-900 text-xs tracking-tight hover:text-amber-600" onClick={(e) => { e.stopPropagation(); onSelectCase(c); }}>
                            {c.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {c.caseNumber}
                            </span>
                            <span className="text-[10px] text-slate-400">Filed {c.year}</span>
                            <div onClick={(e) => e.stopPropagation()} className="inline-block">
                              <InlineCnrEdit
                                initialCnrNumber={c.cnrNumber}
                                onSave={async (newCnr) => {
                                  onUpdateCase({
                                    ...c,
                                    cnrNumber: newCnr
                                  });
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Court Info */}
                      <td className="py-4 px-3 max-w-[240px]">
                        <div className="space-y-0.5">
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

                      {/* Client Info */}
                      <td className="py-4 px-3 max-w-[200px] break-words">
                        {c.clients && c.clients.length > 0 ? (
                          <div className="space-y-0.5 text-left">
                            <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 font-sans font-semibold text-slate-800 text-[10px] sm:text-[10.5px] leading-tight">
                              {c.clients.slice(0, 2).map((client, idx) => (
                                <span key={client.id || idx} className="whitespace-normal break-words inline">
                                  {client.name}{idx < Math.min(2, c.clients.length) - 1 ? ',' : ''}
                                </span>
                              ))}
                              {c.clients.length > 2 && (
                                <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1 rounded hover:bg-amber-100/80 transition-colors border border-amber-200/40 shrink-0">
                                  +{c.clients.length - 2} more
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-[9px] text-slate-400 mt-0.5">
                              {c.clients[0].mobile || 'N/A'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-450 italic font-mono text-[10px]">No Client</span>
                        )}
                      </td>

                      {/* Next Date & Stage */}
                      <td className="py-4 px-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <InlineDateEdit 
                              initialDate={c.nextDate} 
                              isOverdue={isOverdue} 
                              onSave={async (newDateStr) => {
                                onUpdateCase({
                                  ...c,
                                  previousDate: c.nextDate || '',
                                  nextDate: newDateStr
                                });
                              }}
                            />
                          </div>
                          <div>
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${getStageColor(c.stage)}`}>
                              {c.stage}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-3 text-center">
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

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            id={`view-btn-${c.id}`}
                            onClick={(e) => { e.stopPropagation(); onSelectCase(c); }}
                            title="View / Edit Case Details"
                            className="p-1 px-2 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px] border border-amber-200/50 flex items-center gap-1 transition-all"
                          >
                            <Eye size={12} />
                            <span>Diary Trail</span>
                          </button>
                          <button
                            id={`delete-btn-${c.id}`}
                            onClick={(e) => { e.stopPropagation(); setDeleteConfirmCaseId(c.id); }}
                            title="Delete Case"
                            className="p-1 px-2 rounded bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-[11px] border border-rose-200/50 flex items-center gap-1 transition-all"
                          >
                            <Trash2 size={12} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards - No horizontal scrolling */}
          <div className="block md:hidden space-y-4">
            {filteredCases.map((c, index) => {
              const isOverdue = c.status === 'Active' && isDateBeforeToday(c.nextDate);
              return (
                <div
                  key={c.id}
                  id={`case-card-mobile-${c.id}`}
                  onClick={() => onSelectCase(c)}
                  className={`p-4 bg-surface rounded-xl border border-slate-200/85 shadow-sm space-y-4 cursor-pointer transition-all hover:border-amber-400 relative ${
                    isOverdue ? 'border-rose-200 bg-rose-50/5' : ''
                  }`}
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

                  {/* Case Title & Number */}
                  <div className="space-y-1">
                    <h4 className="font-sans font-bold text-slate-900 text-xs sm:text-sm tracking-tight hover:text-amber-600">
                      {c.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[9px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {c.caseNumber}
                      </span>
                      <span className="text-[10px] text-slate-400">Filed {c.year}</span>
                      <div onClick={(e) => e.stopPropagation()} className="inline-block">
                        <InlineCnrEdit
                          initialCnrNumber={c.cnrNumber}
                          onSave={async (newCnr) => {
                            onUpdateCase({
                              ...c,
                              cnrNumber: newCnr
                            });
                          }}
                        />
                      </div>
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

                  {/* Next Date / Stage */}
                  <div className="bg-amber-50/20 p-2.5 rounded-lg border border-amber-100/40 space-y-2">
                    <span className="block text-[9px] font-bold text-amber-800 uppercase tracking-wider font-sans">
                      Next Date / Stage
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div onClick={(e) => e.stopPropagation()}>
                        <InlineDateEdit
                          initialDate={c.nextDate}
                          isOverdue={isOverdue}
                          onSave={async (newDateStr) => {
                            onUpdateCase({
                              ...c,
                              previousDate: c.nextDate || '',
                              nextDate: newDateStr
                            });
                          }}
                        />
                      </div>
                      <div>
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border ${getStageColor(c.stage)}`}>
                          {c.stage}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mobile Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                    <button
                      id={`view-btn-mobile-${c.id}`}
                      onClick={() => onSelectCase(c)}
                      title="View / Edit Case Details"
                      className="p-1 px-2.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px] border border-amber-200/50 flex items-center gap-1 transition-all"
                    >
                      <Eye size={12} />
                      <span>Diary Trail</span>
                    </button>
                    <button
                      id={`delete-btn-mobile-${c.id}`}
                      onClick={(e) => { e.stopPropagation(); setDeleteConfirmCaseId(c.id); }}
                      title="Delete Case"
                      className="p-1 px-2.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-[11px] border border-rose-200/50 flex items-center gap-1 transition-all"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>

      {/* Bulk Import Progress & Results Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-ink-950/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in">
          <div className="bg-surface rounded-xl shadow-xl max-w-md w-full border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 space-y-4">
              {isImporting ? (
                <div className="space-y-4 text-center">
                  <div className="flex justify-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-4 border-ink-900 border-t-transparent"></div>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-slate-900">
                      Importing {importedCount} of {totalRecords} cases...
                    </h3>
                    <p className="text-sm text-slate-500">
                      Please don't close the application or reload.
                    </p>
                  </div>
                  {/* Progress bar */}
                  <div className="space-y-2">
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-ink-900 h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${totalRecords > 0 ? (importedCount / totalRecords) * 100 : 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 font-mono">
                      <span>{importedCount} of {totalRecords} records</span>
                      <span>{totalRecords > 0 ? Math.round((importedCount / totalRecords) * 100) : 0}%</span>
                    </div>
                  </div>
                  {skippedCount > 0 && (
                    <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-100 font-medium animate-pulse">
                      ⚠️ Skipped {skippedCount} sensitive family court record(s).
                    </p>
                  )}
                </div>
              ) : importResult ? (
                <div className="space-y-4 font-sans animate-fade-in">
                  <div className="flex items-center gap-3 text-emerald-600">
                    <div className="bg-emerald-100 p-2 rounded-full">
                      <svg className="w-6 h-6 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">Import Completed</h3>
                  </div>
                  
                  <div className="border border-slate-100 rounded-lg p-4 bg-slate-50 space-y-2">
                    <p className="text-sm font-semibold text-slate-700">
                      {importResult.imported} cases imported, {importResult.skipped} skipped
                    </p>
                    <p className="text-xs text-slate-400 font-mono">
                      Total processed: {importResult.processed} records
                    </p>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => {
                        setShowImportModal(false);
                        setImportResult(null);
                      }}
                      className="bg-ink-900 hover:bg-ink-800 text-white rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer shadow-sm"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal: Clear All Case Data */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-ink-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="clear-all-confirm-modal">
          <div className="bg-surface rounded-xl shadow-xl max-w-md w-full border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="bg-rose-100 p-2.5 rounded-full">
                  <AlertCircle size={24} className="text-rose-600 animate-pulse" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Clear All Case Data</h3>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Are you absolutely sure you want to permanently delete <strong className="text-slate-900">ALL cases and related subcollections</strong> for ALL users?
                </p>
                <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded border border-rose-100 font-medium font-sans">
                  ⚠️ This action is completely IRREVERSIBLE and cannot be undone. All custom files, logs, and diary schedules will be purged.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeClearAllCaseData}
                  className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg cursor-pointer transition-all shadow-sm flex items-center gap-2"
                >
                  <Trash2 size={14} />
                  <span>Confirm Delete All</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading overlay during Wipe operation */}
      {isWipingInProgress && (
        <div className="fixed inset-0 bg-ink-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all" id="wiping-operation-overlay">
          <div className="bg-surface rounded-xl shadow-xl p-8 max-w-xs w-full text-center space-y-4 border border-slate-100">
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-rose-600 border-t-transparent"></div>
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">Purging Database...</h3>
              <p className="text-xs text-slate-500">Executing precise doc removal. Please do not close or refresh.</p>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal: Delete Case */}
      {deleteConfirmCaseId && (
        <div className="fixed inset-0 bg-ink-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="delete-case-confirm-modal">
          <div className="bg-surface rounded-xl shadow-xl max-w-md w-full border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="bg-rose-100 p-2.5 rounded-full">
                  <AlertCircle size={24} className="text-rose-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Delete Case</h3>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete this case?
                </p>
                <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded border border-rose-100 font-medium font-sans">
                  ⚠️ This will permanently remove the case and all its associated hearing history records. This action cannot be undone.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmCaseId(null)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (deleteConfirmCaseId) {
                      try {
                        await onDeleteCase(deleteConfirmCaseId);
                        setDeleteConfirmCaseId(null);
                        if (typeof window !== 'undefined' && (window as any).showAppToast) {
                          (window as any).showAppToast("Case deleted successfully", "success");
                        }
                      } catch (err: any) {
                        console.error("Error deleting case:", err);
                        if (typeof window !== 'undefined' && (window as any).showAppToast) {
                          (window as any).showAppToast("Failed to delete case", "error");
                        } else {
                          alert("Failed to delete case: " + err.message);
                        }
                      }
                    }
                  }}
                  className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg cursor-pointer transition-all shadow-sm flex items-center gap-2"
                >
                  <Trash2 size={14} />
                  <span>Confirm Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conditionally Render AI Guide Modal */}
      {showAiGuide && (
        <AiImportGuideModal onClose={() => setShowAiGuide(false)} />
      )}
    </div>
  );
}
