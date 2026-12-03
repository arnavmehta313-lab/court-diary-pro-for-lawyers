import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  ChevronRight, 
  ChevronLeft, 
  Save, 
  FolderLock, 
  MapPin, 
  Users, 
  CalendarClock, 
  Sparkles,
  Info
} from 'lucide-react';
import { Case, ClientInfo, CaseStatus, CourtType, CaseCategory } from '../types';
import { COURT_TYPES, CASE_CATEGORIES, HEARING_STAGES } from '../data/mockData';

interface AddCaseWizardProps {
  onAddCase: (newCase: Case) => void;
  setCurrentTab: (tab: string) => void;
}

export default function AddCaseWizard({ onAddCase, setCurrentTab }: AddCaseWizardProps) {
  const DRAFT_KEY = 'court_diary_draft';

  // State for Step index (0, 1, 2)
  const [step, setStep] = useState(0);

  // --- Step 1: Court Metadata States ---
  const [title, setTitle] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [courtName, setCourtName] = useState('');
  const [judgeName, setJudgeName] = useState('');
  const [courtType, setCourtType] = useState<CourtType>('Supreme Court of India');
  const [category, setCategory] = useState<CaseCategory>('RCS (Regular Civil Suit)');
  const [status, setStatus] = useState<CaseStatus>('Active');

  // --- Step 2: Client Information States ---
  const [clientsList, setClientsList] = useState<ClientInfo[]>([]);
  // Individual client input fields
  const [clientName, setClientName] = useState('');
  const [clientMobile, setClientMobile] = useState('');
  const [clientAltMobile, setClientAltMobile] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');

  // --- Step 3: Hearing Date & Notes States ---
  const [previousHearingDate, setPreviousHearingDate] = useState('');
  const [nextHearingDate, setNextHearingDate] = useState('');
  const [currentStage, setCurrentStage] = useState('Filing');
  const [remarks, setRemarks] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [advocateNotes, setAdvocateNotes] = useState('');

  // General States
  const [validationError, setValidationError] = useState('');
  const [draftLoadedMsg, setDraftLoadedMsg] = useState(false);

  // --- 1. Load Draft from localStorage on mount (Auto-Save requirement) ---
  useEffect(() => {
    const draftStr = localStorage.getItem(DRAFT_KEY);
    if (draftStr) {
      try {
        const draft = JSON.parse(draftStr);
        if (draft.title || draft.caseNumber || draft.clientsList?.length > 0) {
          setTitle(draft.title || '');
          setCaseNumber(draft.caseNumber || '');
          setYear(draft.year || new Date().getFullYear());
          setCourtName(draft.courtName || '');
          setJudgeName(draft.judgeName || '');
          setCourtType(draft.courtType || 'Supreme Court of India');
          setCategory(draft.category || 'RCS (Regular Civil Suit)');
          setStatus(draft.status || 'Active');
          setClientsList(draft.clientsList || []);
          setPreviousHearingDate(draft.previousHearingDate || '');
          setNextHearingDate(draft.nextHearingDate || '');
          setCurrentStage(draft.currentStage || 'Filing');
          setRemarks(draft.remarks || '');
          setInternalNotes(draft.internalNotes || '');
          setAdvocateNotes(draft.advocateNotes || '');
          setDraftLoadedMsg(true);
        }
      } catch (e) {
        console.error('Failed to restore draft', e);
      }
    }
  }, []);

  // --- 2. Auto-Save Draft to localStorage whenever inputs change ---
  useEffect(() => {
    const draftPayload = {
      title,
      caseNumber,
      year,
      courtName,
      judgeName,
      courtType,
      category,
      status,
      clientsList,
      previousHearingDate,
      nextHearingDate,
      currentStage,
      remarks,
      internalNotes,
      advocateNotes
    };
    if (title || caseNumber || clientsList.length > 0) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftPayload));
    }
  }, [
    title, caseNumber, year, courtName, judgeName, courtType, category, status,
    clientsList, previousHearingDate, nextHearingDate, currentStage,
    remarks, internalNotes, advocateNotes
  ]);

  // Method to remove draft after successful addition
  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
  };

  // --- 3. Step Navigation & Validation Handlers ---
  const handleNextStep = () => {
    setValidationError('');
    
    if (step === 0) {
      // Validate Step 1
      if (!title.trim()) {
        setValidationError('Case Title is required (e.g. Acme Corp Vs John Doe).');
        return;
      }
      if (!caseNumber.trim()) {
        setValidationError('Case Registration Number is required.');
        return;
      }
      if (!courtName.trim()) {
        setValidationError('Courtroom or Bench Name is required.');
        return;
      }
    }

    if (step === 1) {
      // Validate Step 2: At least 1 client is heavily recommended
      if (clientsList.length === 0) {
        setValidationError('Please add at least one client contact profile before proceeding.');
        return;
      }
    }

    setStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setValidationError('');
    setStep(prev => prev - 1);
  };

  // --- 4. Sub-method: Add Client to list (Step 2) ---
  const handleAddClientToList = (e: React.MouseEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!clientName.trim()) {
      setValidationError('Client Name is required.');
      return;
    }
    if (!clientMobile.trim()) {
      setValidationError('Client Phone Number is required.');
      return;
    }

    const newClient: ClientInfo = {
      id: 'cl-' + Date.now(),
      name: clientName.trim(),
      mobile: clientMobile.trim(),
      altMobile: clientAltMobile.trim(),
      email: clientEmail.trim(),
      address: clientAddress.trim()
    };

    setClientsList(prev => [...prev, newClient]);

    // Clear client fields
    setClientName('');
    setClientMobile('');
    setClientAltMobile('');
    setClientEmail('');
    setClientAddress('');
  };

  const handleRemoveClientFromList = (clientId: string) => {
    setClientsList(prev => prev.filter(c => c.id !== clientId));
  };

  // --- 5. Submit Completed Case (Step 3) ---
  const handleSubmitCase = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!caseNumber || !caseNumber.trim()) {
      setValidationError('Case Number is a required field.');
      return;
    }
    if (!year || isNaN(Number(year)) || Number(year) < 1800 || Number(year) > 2100) {
      setValidationError('Please enter a valid legal Year (between 1800 and 2100).');
      return;
    }
    if (!courtName || !courtName.trim()) {
      setValidationError('Court Name is a required field.');
      return;
    }
    if (!status) {
      setValidationError('Status is a required field.');
      return;
    }
    if (!nextHearingDate) {
      setValidationError('Please schedule the first upcoming Hearing Date (Next Date).');
      return;
    }

    const newCase: Case = {
      id: 'case-' + Date.now(),
      title: title.trim(),
      caseNumber: caseNumber.trim().toUpperCase(),
      year: Number(year),
      courtName: courtName.trim(),
      judgeName: judgeName.trim(),
      courtType,
      category,
      clients: clientsList,
      advocateNotes: advocateNotes.trim(),
      status,
      previousDate: previousHearingDate || '2026-06-12', // baseline or custom
      nextDate: nextHearingDate,
      stage: currentStage,
      remarks: remarks.trim() || 'Notice issued / Scheduled',
      internalNotes: internalNotes.trim(),
      hearingHistory: [],
      documents: []
    };

    onAddCase(newCase);
    clearDraft();
    if (typeof window !== 'undefined' && (window as any).showAppToast) {
      (window as any).showAppToast('Case added successfully', 'success');
    }
    setCurrentTab('cases'); // Redirect to cases list
  };

  const getFormatHint = (cat: string): string => {
    if (cat.includes('RCS')) {
      return 'Format: RCS No. ___ / ____';
    }
    if (cat.includes('Consumer Complaint')) {
      return 'Format: CC No. ___ / ____';
    }
    if (cat.includes('Writ Petition')) {
      return 'Format: WP No. ___ / ____';
    }
    if (cat.includes('DRT Case')) {
      return 'Format: DRT No. ___ / ____';
    }
    return 'Format: Case No. ___ / ____';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6" id="add-case-wizard-root">
      
      {/* Title & Wizard Header */}
      <div>
        <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight">
          Create Case File
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Register brand new legal cases using the secure metadata wizard
        </p>
      </div>

      {/* Auto-Draft Notification bar */}
      {draftLoadedMsg && (
        <div className="flex items-center justify-between p-3.5 bg-amber-50 border border-amber-200/60 rounded-xl text-xs text-amber-900 shadow-sm">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-amber-500 shrink-0" />
            <p>
              <span className="font-bold">Draft Restored!</span> We auto-loaded your previously unsaved litigation metadata.
            </p>
          </div>
          <button 
            type="button" 
            onClick={() => { localStorage.removeItem(DRAFT_KEY); setDraftLoadedMsg(false); }}
            className="font-semibold text-[10px] text-amber-700 hover:underline uppercase tracking-wide"
          >
            Clear Draft
          </button>
        </div>
      )}

      {/* Step Indicators */}
      <div className="bg-surface rounded-xl border border-slate-100 p-4 shadow-sm flex items-center justify-between">
        {[
          { idx: 0, label: 'Litigation Metadata', icon: FolderLock },
          { idx: 1, label: 'Client Contact Panel', icon: Users },
          { idx: 2, label: 'Hearing Diary & Notes', icon: CalendarClock }
        ].map((s) => {
          const Icon = s.icon;
          const isCompleted = step > s.idx;
          const isActive = step === s.idx;
          return (
            <div key={s.idx} className="flex-1 flex items-center gap-2.5 px-3">
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold transition-all ${
                isActive 
                  ? 'bg-amber-500 text-slate-950 border-amber-500 font-extrabold ring-4 ring-amber-100'
                  : isCompleted 
                  ? 'bg-ink-900 border-ink-900 text-amber-400'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}>
                {isCompleted ? '✓' : s.idx + 1}
              </div>
              <div className="hidden md:block">
                <p className={`text-xs font-bold leading-none ${isActive ? 'text-slate-900' : isCompleted ? 'text-slate-700' : 'text-slate-400'}`}>
                  {s.label}
                </p>
                <span className="text-[10px] text-slate-400">Step {s.idx + 1} of 3</span>
              </div>
              {s.idx < 2 && (
                <div className="hidden md:block flex-1 border-t border-slate-200 ml-4 shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Wizard Step Forms inside single styled Container */}
      <div className="bg-surface rounded-xl border border-slate-100 shadow-sm overflow-hidden p-6">
        
        {/* Validation Errors banner */}
        {validationError && (
          <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold flex items-center gap-1.5 animate-bounce">
            <Info size={15} />
            <span>{validationError}</span>
          </div>
        )}

        {/* ================== STEP 1: Metadata ================== */}
        {step === 0 && (
          <div className="space-y-5" id="step-metadata-fields">
            <div className="border-b border-slate-100 pb-2.5">
              <h3 className="font-sans font-bold text-slate-900 text-sm">Step 1: Core Litigation Profile</h3>
              <p className="text-xs text-slate-400">Define case titles, record file registration, and set courtroom jurisdiction</p>
            </div>

            <div className="grid gap-4.5 sm:grid-cols-2">
              {/* Case Title Party VS Party */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Case Title (e.g. Party A Vs Party B) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  id="case-title-input"
                  placeholder="e.g. Priya Sharma Vs State of Goa & Ors."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Case registration Number */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Case Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  id="case-num-input"
                  placeholder="e.g. WP 1202/2026"
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
                <p className="text-[11px] text-amber-600 font-mono font-medium mt-1">
                  {getFormatHint(category)}
                </p>
              </div>

              {/* Year of Filing */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Year of Filing <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  id="case-year-input"
                  min={2000}
                  max={2030}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Court Types Dropdown */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Court / Forum <span className="text-rose-500">*</span>
                </label>
                <select
                  id="court-type-input"
                  value={courtType}
                  onChange={(e) => setCourtType(e.target.value as CourtType)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-surface relative z-10 pointer-events-auto cursor-pointer"
                >
                  <optgroup label="Supreme Court & High Courts">
                    <option value="Supreme Court of India">Supreme Court of India</option>
                    <option value="High Court">High Court</option>
                    <option value="High Court Bench">High Court Bench</option>
                  </optgroup>
                  <optgroup label="District Courts">
                    <option value="District Court">District Court</option>
                    <option value="Civil Judge (Senior Division)">Civil Judge (Senior Division)</option>
                    <option value="Civil Judge (Junior Division)">Civil Judge (Junior Division)</option>
                    <option value="Chief Judicial Magistrate (CJM)">Chief Judicial Magistrate (CJM)</option>
                    <option value="Judicial Magistrate First Class (JMFC)">Judicial Magistrate First Class (JMFC)</option>
                    <option value="Additional District Judge">Additional District Judge</option>
                    <option value="Additional Sessions Judge">Additional Sessions Judge</option>
                    <option value="Metropolitan Magistrate">Metropolitan Magistrate</option>
                  </optgroup>
                  <optgroup label="Revenue & Executive Courts">
                    <option value="Collector / District Magistrate">Collector / District Magistrate</option>
                    <option value="Sub-Divisional Magistrate (SDM)">Sub-Divisional Magistrate (SDM)</option>
                    <option value="Tehsildar">Tehsildar</option>
                    <option value="Naib Tehsildar">Naib Tehsildar</option>
                    <option value="Revenue Tribunal">Revenue Tribunal</option>
                    <option value="Board of Revenue">Board of Revenue</option>
                  </optgroup>
                  <optgroup label="Rent & Tenancy">
                    <option value="Rent Controller">Rent Controller</option>
                    <option value="Rent Control Tribunal">Rent Control Tribunal</option>
                    <option value="Additional Rent Controller">Additional Rent Controller</option>
                  </optgroup>
                  <optgroup label="Tribunals & Commissions">
                    <option value="Debt Recovery Tribunal (DRT)">Debt Recovery Tribunal (DRT)</option>
                    <option value="Debt Recovery Appellate Tribunal (DRAT)">Debt Recovery Appellate Tribunal (DRAT)</option>
                    <option value="National Company Law Tribunal (NCLT)">National Company Law Tribunal (NCLT)</option>
                    <option value="National Company Law Appellate Tribunal (NCLAT)">National Company Law Appellate Tribunal (NCLAT)</option>
                    <option value="Income Tax Appellate Tribunal (ITAT)">Income Tax Appellate Tribunal (ITAT)</option>
                    <option value="GST Appellate Authority">GST Appellate Authority</option>
                    <option value="Customs Excise & Service Tax Appellate Tribunal (CESTAT)">Customs Excise & Service Tax Appellate Tribunal (CESTAT)</option>
                    <option value="National Consumer Disputes Redressal Commission (NCDRC)">National Consumer Disputes Redressal Commission (NCDRC)</option>
                    <option value="State Consumer Disputes Redressal Commission (SCDRC)">State Consumer Disputes Redressal Commission (SCDRC)</option>
                    <option value="District Consumer Disputes Redressal Commission (DCDRC)">District Consumer Disputes Redressal Commission (DCDRC)</option>
                    <option value="Motor Accident Claims Tribunal (MACT)">Motor Accident Claims Tribunal (MACT)</option>
                    <option value="Labour Court">Labour Court</option>
                    <option value="Industrial Tribunal">Industrial Tribunal</option>
                    <option value="Central Administrative Tribunal (CAT)">Central Administrative Tribunal (CAT)</option>
                    <option value="Armed Forces Tribunal">Armed Forces Tribunal</option>
                    <option value="Telecom Disputes Settlement Appellate Tribunal (TDSAT)">Telecom Disputes Settlement Appellate Tribunal (TDSAT)</option>
                    <option value="Real Estate Regulatory Authority (RERA)">Real Estate Regulatory Authority (RERA)</option>
                    <option value="Appellate Tribunal for RERA">Appellate Tribunal for RERA</option>
                  </optgroup>
                  <optgroup label="Commissioner & Other Forums">
                    <option value="Commissioner (Appeals) — Income Tax">Commissioner (Appeals) — Income Tax</option>
                    <option value="Commissioner (Appeals) — Customs/GST">Commissioner (Appeals) — Customs/GST</option>
                    <option value="Commissioner of Police">Commissioner of Police</option>
                    <option value="Regional Transport Authority (RTA)">Regional Transport Authority (RTA)</option>
                    <option value="Charity Commissioner">Charity Commissioner</option>
                    <option value="Endowments Commissioner">Endowments Commissioner</option>
                    <option value="Co-operative Court">Co-operative Court</option>
                    <option value="Co-operative Appellate Court">Co-operative Appellate Court</option>
                  </optgroup>
                </select>
              </div>

              {/* Courtroom specific bench Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Court Name / Room / Bench <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  id="court-name-input"
                  placeholder="e.g. High Court, Single Bench Room-3"
                  value={courtName}
                  onChange={(e) => setCourtName(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Presiding Judge Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Presiding Judge Name
                </label>
                <input
                  type="text"
                  id="judge-name-input"
                  placeholder="e.g. Hon'ble Justice S. K. Gupta"
                  value={judgeName}
                  onChange={(e) => setJudgeName(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Case Category dropdown */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Case Type <span className="text-rose-500">*</span>
                </label>
                <select
                  id="category-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CaseCategory)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-surface relative z-10 pointer-events-auto cursor-pointer"
                >
                  <optgroup label="Civil Cases">
                    <option value="RCS (Regular Civil Suit)">RCS (Regular Civil Suit)</option>
                    <option value="Special Civil Suit">Special Civil Suit</option>
                    <option value="Summary Civil Suit">Summary Civil Suit</option>
                    <option value="Election Petition">Election Petition</option>
                    <option value="Testamentary Case">Testamentary Case</option>
                    <option value="Probate Case">Probate Case</option>
                    <option value="Insolvency Petition">Insolvency Petition</option>
                    <option value="Land Acquisition Case">Land Acquisition Case</option>
                    <option value="Injunction Suit">Injunction Suit</option>
                  </optgroup>
                  <optgroup label="Criminal Cases">
                    <option value="Sessions Case">Sessions Case</option>
                    <option value="Criminal Appeal">Criminal Appeal</option>
                    <option value="Criminal Revision">Criminal Revision</option>
                    <option value="Criminal Misc. Application">Criminal Misc. Application</option>
                    <option value="Complaint Case">Complaint Case</option>
                    <option value="Summary Case">Summary Case</option>
                    <option value="Warrant Case">Warrant Case</option>
                  </optgroup>
                  <optgroup label="Consumer Cases">
                    <option value="Consumer Complaint">Consumer Complaint</option>
                    <option value="Consumer Appeal">Consumer Appeal</option>
                    <option value="Consumer Revision">Consumer Revision</option>
                  </optgroup>
                  <optgroup label="Family / Matrimonial">
                    <option value="Divorce Petition">Divorce Petition</option>
                    <option value="Maintenance Application">Maintenance Application</option>
                    <option value="Custody Petition">Custody Petition</option>
                    <option value="Adoption Petition">Adoption Petition</option>
                    <option value="Domestic Violence Case">Domestic Violence Case</option>
                    <option value="Hindu Marriage Petition">Hindu Marriage Petition</option>
                  </optgroup>
                  <optgroup label="Revenue / Rent">
                    <option value="Rent Control Case (RCC)">Rent Control Case (RCC)</option>
                    <option value="Eviction Petition">Eviction Petition</option>
                    <option value="Revenue Appeal">Revenue Appeal</option>
                    <option value="Tenancy Dispute">Tenancy Dispute</option>
                  </optgroup>
                  <optgroup label="Tribunal Cases">
                    <option value="DRT Case (Debt Recovery Tribunal)">DRT Case (Debt Recovery Tribunal)</option>
                    <option value="DRAT Appeal">DRAT Appeal</option>
                    <option value="Labour Court Case">Labour Court Case</option>
                    <option value="Industrial Dispute">Industrial Dispute</option>
                    <option value="Motor Accident Claim (MACT)">Motor Accident Claim (MACT)</option>
                    <option value="Income Tax Appeal">Income Tax Appeal</option>
                    <option value="GST Appeal">GST Appeal</option>
                    <option value="Custom / Excise Appeal">Custom / Excise Appeal</option>
                  </optgroup>
                  <optgroup label="Writ / Constitutional">
                    <option value="Writ Petition (Civil)">Writ Petition (Civil)</option>
                    <option value="Writ Petition (Criminal)">Writ Petition (Criminal)</option>
                    <option value="PIL (Public Interest Litigation)">PIL (Public Interest Litigation)</option>
                    <option value="Constitutional Petition">Constitutional Petition</option>
                  </optgroup>
                  <optgroup label="Execution / Miscellaneous">
                    <option value="Execution Petition">Execution Petition</option>
                    <option value="Arbitration Case">Arbitration Case</option>
                    <option value="Misc. Civil Application">Misc. Civil Application</option>
                    <option value="Misc. Criminal Application">Misc. Criminal Application</option>
                    <option value="Contempt Petition">Contempt Petition</option>
                  </optgroup>
                </select>
              </div>

              {/* Initial active Status */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Suit Active Status
                </label>
                <select
                  id="status-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CaseStatus)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-surface relative z-10 pointer-events-auto cursor-pointer"
                >
                  <option value="Active">Active</option>
                  <option value="Stayed">Stayed</option>
                  <option value="Disposed">Disposed / Archived</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ================== STEP 2: Client Contacts ================== */}
        {step === 1 && (
          <div className="space-y-5" id="step-clients-fields">
            <div className="border-b border-slate-100 pb-2.5">
              <h3 className="font-sans font-bold text-slate-900 text-sm">Step 2: Client Information Panel</h3>
              <p className="text-xs text-slate-400">Append one or multiple clients. Minimum one client profile is strictly required</p>
            </div>

            {/* Individual Client Add Subform */}
            <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-xl space-y-4">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <Plus size={14} className="text-amber-500" />
                <span>Input Client Details</span>
              </h4>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2 space-y-1">
                  <input
                    type="text"
                    placeholder="Full Client Name *"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full p-2 text-xs bg-surface rounded-lg border border-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <input
                    type="text"
                    placeholder="Mobile Phone Number *"
                    value={clientMobile}
                    onChange={(e) => setClientMobile(e.target.value)}
                    className="w-full p-2 text-xs bg-surface rounded-lg border border-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <input
                    type="text"
                    placeholder="Alternate Mobile (Optional)"
                    value={clientAltMobile}
                    onChange={(e) => setClientAltMobile(e.target.value)}
                    className="w-full p-2 text-xs bg-surface rounded-lg border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <input
                    type="email"
                    placeholder="Email Address (Optional for reminder copies)"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full p-2 text-xs bg-surface rounded-lg border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <textarea
                    placeholder="Permanent residential/commercial postal address"
                    rows={2}
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    className="w-full p-2 text-xs bg-surface rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  id="add-client-to-list-btn"
                  onClick={handleAddClientToList}
                  className="bg-ink-900 hover:bg-ink-800 text-slate-50 text-xs font-bold py-1.5 px-3 rounded-lg shadow"
                >
                  Attach Client Profile
                </button>
              </div>
            </div>

            {/* Added clients List preview */}
            <div className="space-y-2 mt-4">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                Attached Clients on Case Folder ({clientsList.length})
              </h4>
              
              {clientsList.length === 0 ? (
                <div className="text-center p-6 border border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
                  No clients attached yet. Use the card above to register contacts.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden bg-slate-50/20">
                  {clientsList.map((cl, idx) => (
                    <div key={cl.id} className="p-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-slate-800 text-xs">
                          {cl.name} <span className="ml-1.5 font-normal text-[10px] text-slate-400 bg-slate-100 px-1 py-0.2 rounded font-mono uppercase">{idx === 0 ? 'Primary' : 'Secondary'}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Phone: <span className="font-mono">{cl.mobile}</span> {cl.email ? `• Match Email: ${cl.email}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveClientFromList(cl.id)}
                        className="text-slate-400 hover:text-red-600 p-1"
                        title="Remove Client"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================== STEP 3: Planning Dates & Notes ================== */}
        {step === 2 && (
          <div className="space-y-5" id="step-dates-fields">
            <div className="border-b border-slate-100 pb-2.5">
              <h3 className="font-sans font-bold text-slate-900 text-sm">Step 3: Hearing Calendar & Advocate Brief</h3>
              <p className="text-xs text-slate-400">Initialize hearing date logs and append custom attorney briefs</p>
            </div>

            <div className="grid gap-4.5 sm:grid-cols-2">
              {/* Previous Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Last Previous hearing Date
                </label>
                <input
                  type="date"
                  id="prev-date-input"
                  value={previousHearingDate}
                  onChange={(e) => setPreviousHearingDate(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200"
                />
              </div>

              {/* Next upcoming Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  First Next Scheduled Hearing Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  id="next-date-input"
                  value={nextHearingDate}
                  onChange={(e) => setNextHearingDate(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Initial Stage */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Initial Status Stage of Docket
                </label>
                <select
                  id="stage-input"
                  value={currentStage}
                  onChange={(e) => setCurrentStage(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-surface relative z-10 pointer-events-auto cursor-pointer"
                >
                  {HEARING_STAGES.map(stage => <option key={stage} value={stage}>{stage}</option>)}
                </select>
              </div>

              {/* Remarks outcome */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Primary Remarks / Court Directions
                </label>
                <input
                  type="text"
                  id="remarks-input"
                  placeholder="e.g. Appearance of accused. Notice copy service verification."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              {/* Internal notes */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Internal notes for advocate office prep
                </label>
                <textarea
                  rows={2}
                  id="internal-notes-input"
                  placeholder="e.g. Check client proof signatures. Fee installment duplicate collection."
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200"
                />
              </div>

              {/* Rich briefs advocate notes from Section 5 */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Advocate Brief Notes / Case Summary Dossier
                </label>
                <textarea
                  rows={3}
                  id="adv-notes-input"
                  placeholder="Detailed instructions received from clients. Important legal developments or required citation files..."
                  value={advocateNotes}
                  onChange={(e) => setAdvocateNotes(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-200"
                />
              </div>
            </div>
          </div>
        )}

        {/* --- NAVIGATION FOOTER KEYS --- */}
        <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={step === 0 ? () => setCurrentTab('cases') : handlePrevStep}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface hover:bg-slate-50 text-slate-700 px-4 py-2 text-xs font-semibold transition-all"
          >
            <ChevronLeft size={15} />
            <span>{step === 0 ? 'Back to Cases' : 'Previous Step'}</span>
          </button>

          {step < 2 ? (
            <button
              type="button"
              id="wizard-next-btn"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 hover:bg-ink-800 text-slate-50 px-4 py-2 text-xs font-semibold shadow transition-all"
            >
              <span>Continue Prep</span>
              <ChevronRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              id="wizard-save-btn"
              onClick={handleSubmitCase}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 px-5 py-2 text-xs font-bold shadow-md shadow-amber-500/10 transition-all"
            >
              <Save size={15} className="stroke-[2.5]" />
              <span>Register Litigation Folder</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
