import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { 
  X, 
  Calendar, 
  FileText, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  Plus, 
  Paperclip, 
  History,
  FileCode,
  Globe,
  CornerDownRight,
  Send,
  Edit2,
  Save,
  CheckCircle,
  FileCheck,
  AlertCircle,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { Case, ClientInfo, CaseStatus, CourtType, CaseCategory, HearingEntry, CaseDoc, getTodayDDMMYYYY } from '../types';
import { COURT_TYPES, CASE_CATEGORIES, HEARING_STAGES } from '../data/mockData';

const getFormatHint = (cat: string): string => {
  if (!cat) return 'Format: Case No. ___ / ____';
  const lowered = cat.toLowerCase();
  if (lowered.includes('rcs')) {
    return 'Format: RCS No. ___ / ____';
  }
  if (lowered.includes('consumer complaint')) {
    return 'Format: CC No. ___ / ____';
  }
  if (lowered.includes('writ petition')) {
    return 'Format: WP No. ___ / ____';
  }
  if (lowered.includes('drt case')) {
    return 'Format: DRT No. ___ / ____';
  }
  return 'Format: Case No. ___ / ____';
};

interface CaseDetailModalProps {
  key?: string;
  caseItem: Case | null;
  onClose: () => void;
  onUpdateCase: (updatedCase: Case) => void;
  onDeleteCase?: (caseId: string) => Promise<void> | void;
  onLogCommunication: (
    channel: 'SMS' | 'WhatsApp' | 'Email',
    recipient: string,
    text: string,
    contact?: string,
    caseId?: string,
    clientId?: string,
    status?: string
  ) => void;
  userDisplayName: string;
}

export default function CaseDetailModal({ 
  caseItem, 
  onClose, 
  onUpdateCase,
  onDeleteCase,
  onLogCommunication,
  userDisplayName
}: CaseDetailModalProps) {
  if (!caseItem) return null;

  const safeAlert = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (typeof window !== 'undefined' && (window as any).showAppToast) {
      (window as any).showAppToast(msg, type);
    } else {
      console.log("App Toast fallback:", msg);
    }
  };

  const [activeTab, setActiveTab] = useState<'details' | 'trail' | 'info' | 'clients' | 'docs'>('details');
  const [editingBasic, setEditingBasic] = useState(false);

  // Dispose & Delete Modal state
  const [showDisposeModal, setShowDisposeModal] = useState(false);
  const [disposalReason, setDisposalReason] = useState('Judgment Given');
  const [disposalRemarks, setDisposalRemarks] = useState('');
  const [showDeleteCaseModal, setShowDeleteCaseModal] = useState(false);
  const [isDeletingCase, setIsDeletingCase] = useState(false);

  const handleDeleteClient = (clientId: string) => {
    if (caseItem.clients.length <= 1) {
      safeAlert('Every case must have at least one client contact.', 'error');
      return;
    }
    const updatedClients = caseItem.clients.filter(c => c.id !== clientId);
    onUpdateCase({
      ...caseItem,
      clients: updatedClients
    });
    if (selectedClientIndex >= updatedClients.length) {
      setSelectedClientIndex(Math.max(0, updatedClients.length - 1));
    }
    safeAlert('Client removed from case dossier', 'success');
  };

  const handleDisposeCaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const todayStr = getTodayDDMMYYYY();
    const updated: Case = {
      ...caseItem,
      status: `Disposed - ${disposalReason}`,
      disposedDate: todayStr,
      disposalRemarks: disposalRemarks
    };
    onUpdateCase(updated);
    setShowDisposeModal(false);
    setDisposalRemarks('');
    safeAlert(`Case disposed successfully as: ${disposalReason}`, 'success');
  };

  // Editable Basic Info State
  const [title, setTitle] = useState(caseItem.title);
  const [caseNumber, setCaseNumber] = useState(caseItem.caseNumber);
  const [year, setYear] = useState(caseItem.year);
  const [courtName, setCourtName] = useState(caseItem.courtName);
  const [judgeNameInput, setJudgeNameInput] = useState(caseItem.judgeName && caseItem.judgeName !== 'Not Assigned' ? caseItem.judgeName : '');
  const [courtType, setCourtType] = useState<CourtType>(caseItem.courtType);
  const [category, setCategory] = useState<CaseCategory>(caseItem.category);
  const [status, setStatus] = useState<CaseStatus>(caseItem.status);
  const [advocateNotes, setAdvocateNotes] = useState(caseItem.advocateNotes);

  const [subcollectionHistory, setSubcollectionHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId || !caseItem.id) {
      setLoadingHistory(false);
      return;
    }

    const historyCollRef = collection(db, 'users', currentUserId, 'cases', caseItem.id, 'hearingHistory');
    const historyQuery = query(historyCollRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(historyQuery, (snap) => {
      const list: any[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
        });
      });
      setSubcollectionHistory(list);
      setLoadingHistory(false);
    }, (err) => {
      console.error("Error fetching hearing history subcollection:", err);
      setLoadingHistory(false);
    });

    return () => unsubscribe();
  }, [caseItem.id]);

  // Update Hearing Schedule State (Automatic Date Movement Section)
  const [nextDateInput, setNextDateInput] = useState('');
  const [stageInput, setStageInput] = useState(caseItem.stage);
  const [remarksInput, setRemarksInput] = useState('');
  const [internalNotesInput, setInternalNotesInput] = useState('');
  
  // Notification Simulator State
  const [selectedClientIndex, setSelectedClientIndex] = useState(0);
  const [selectedChannel, setSelectedChannel] = useState<'SMS' | 'WhatsApp' | 'Email'>('SMS');
  const [customMessage, setCustomMessage] = useState('');
  const [notificationSuccess, setNotificationSuccess] = useState(false);

  // Document Vault State
  const [docNameInput, setDocNameInput] = useState('');
  const [docTypeInput, setDocTypeInput] = useState('application/pdf');
  const [selectedRealFile, setSelectedRealFile] = useState<File | null>(null);

  // Client addition state
  const [newClientName, setNewClientName] = useState('');
  const [newClientMobile, setNewClientMobile] = useState('');
  const [newClientAltMobile, setNewClientAltMobile] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [showAddClientForm, setShowAddClientForm] = useState(false);

  // Validation messages
  const [hearingError, setHearingError] = useState('');

  // 1. Handle basic info update save
  const handleSaveBasic = () => {
    if (!title || !caseNumber) return;
    const updated = {
      ...caseItem,
      title,
      caseNumber,
      year: Number(year),
      courtName,
      judgeName: judgeNameInput,
      courtType,
      category,
      status,
      advocateNotes
    };
    onUpdateCase(updated);
    setEditingBasic(false);
  };

  // 2. Handle Automatic Date Movement Update (Hearing entry added)
  const handleHearingUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextDateInput) {
      setHearingError('Please enter a valid Next Hearing Date.');
      return;
    }
    setHearingError('');

    // Prepare history item using the current case state values (old NEXT remains as previous date)
    const newHistoryEntry: HearingEntry = {
      id: 'h-' + Date.now(),
      previousDate: caseItem.previousDate,
      nextDate: caseItem.nextDate, // Old Next Date moves to Previous
      stage: caseItem.stage,     // Old Stage
      remarks: caseItem.remarks, // Old remarks of this hearing
      internalNotes: caseItem.internalNotes // Old internal notes
    };

    // Update case details corresponding to "Automatic Date Movement Feature"
    const updated: Case = {
      ...caseItem,
      previousDate: caseItem.nextDate, // Move Next Date into Previous
      nextDate: nextDateInput,         // Newly input Next Date
      stage: stageInput,               // Newly updated stage
      remarks: remarksInput,           // Newly updated remarks of session
      internalNotes: internalNotesInput, // Newly updated internal notes
      hearingHistory: [newHistoryEntry, ...caseItem.hearingHistory] // Prepends history
    };

    onUpdateCase(updated);
    
    // Clear inputs
    setNextDateInput('');
    setRemarksInput('');
    setInternalNotesInput('');
    
    // Auto toast or status message
    safeAlert('Case updated successfully', 'success');
  };

  // 3. Document addition (Real conversion of uploaded files to base64 for durable Storage in Firestore)
  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNameInput || !selectedRealFile) {
      safeAlert('Please select a file and enter a title', 'error');
      return;
    }

    if (selectedRealFile.size > 850 * 1024) {
      safeAlert('File too large (maximum 800 KB)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      const kbSize = (selectedRealFile.size / 1024).toFixed(1);

      const newDoc: CaseDoc = {
        id: 'doc-' + Date.now(),
        name: docNameInput,
        type: selectedRealFile.type || docTypeInput,
        uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        size: `${kbSize} KB`,
        fileUrl: base64Data
      };

      const updated = {
        ...caseItem,
        documents: [...caseItem.documents, newDoc]
      };
      
      onUpdateCase(updated);
      setDocNameInput('');
      setSelectedRealFile(null);
      
      // Reset physical upload input manually
      const fileInput = document.getElementById('real-file-upload-input') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    };

    reader.onerror = (error) => {
      console.error('Failed to read file:', error);
      safeAlert('Failed to read file', 'error');
    };

    reader.readAsDataURL(selectedRealFile);
  };

  const downloadRealFile = (docObj: CaseDoc) => {
    if (!docObj.fileUrl) {
      safeAlert('File download not available in simulation mode', 'error');
      return;
    }
    try {
      const link = document.createElement('a');
      link.href = docObj.fileUrl;
      link.download = docObj.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download failure:', err);
      safeAlert('Failed to download file', 'error');
    }
  };

  const handleDeleteDoc = (docId: string) => {
    const updated = {
      ...caseItem,
      documents: caseItem.documents.filter(d => d.id !== docId)
    };
    onUpdateCase(updated);
  };

  // 4. Client addition
  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName || !newClientMobile) return;

    const newClient: ClientInfo = {
      id: 'cl-' + Date.now(),
      name: newClientName,
      mobile: newClientMobile,
      altMobile: newClientAltMobile,
      email: newClientEmail,
      address: newClientAddress
    };

    const updated = {
      ...caseItem,
      clients: [...caseItem.clients, newClient]
    };
    onUpdateCase(updated);

    // Reset client inputs
    setNewClientName('');
    setNewClientMobile('');
    setNewClientAltMobile('');
    setNewClientEmail('');
    setNewClientAddress('');
    setShowAddClientForm(false);
  };

  // 5. Trigger notifications simulation (WhatsApp / SMS / Email) - PRD Section 10
  const getNotificationMessage = (channel: 'SMS' | 'WhatsApp' | 'Email', client: ClientInfo) => {
    const nextDateStr = caseItem.nextDate || '[Next Date]';
    const courtNameStr = caseItem.courtName || '[Court Name]';
    const caseNumStr = caseItem.caseNumber || '';
    const titleStr = caseItem.title || '';

    // Standard client name or generic fallback
    const clientNameStr = client && client.name ? client.name : '';

    // STEP 1 - LOG 3: print exactly what name/text is being used to build each notification message and where it is from
    console.log(`=== STEP 1 - NOTIFICATION GENERATION DIAGNOSTIC ===`);
    console.log(`Recipient Name (client.name): "${clientNameStr}". Reconciled from current active Firestore document (caseItem.clients[${selectedClientIndex}].name)`);
    console.log(`Case Title (caseItem.title): "${titleStr}". Reconciled from current active Firestore document title field`);
    console.log(`Case Number (caseItem.caseNumber): "${caseNumStr}". Reconciled from current active Firestore document caseNumber field`);
    console.log(`Next Hearing Date (caseItem.nextDate): "${nextDateStr}". Reconciled from current active Firestore document nextDate field`);
    console.log(`Court Room (caseItem.courtName): "${courtNameStr}". Reconciled from current active Firestore document courtName field`);
    console.log(`===================================================`);

    const finalClientName = clientNameStr ? clientNameStr : 'Client';
    const finalTitleStr = titleStr ? `matter ${titleStr}` : 'legal case';

    switch (channel) {
      case 'SMS':
        return `Dear ${finalClientName}, your case ${caseNumStr || 'hearing'} is listed before ${courtNameStr || 'the court'} on ${nextDateStr}. Please contact your advocate if required.`;
      case 'WhatsApp':
        return `Reminder: Your ${finalTitleStr} is scheduled on ${nextDateStr} before ${courtNameStr || 'the court'}.`;
      case 'Email':
        const senderSuffix = userDisplayName.includes('@') ? `Office of ${userDisplayName}` : `Office of Adv. ${userDisplayName}`;
        return `Dear ${finalClientName},\n\nThis is an automated reminder that your legal case is listed for hearing:\n\nCase: ${titleStr || 'Legal Matter'}\nCase Number: ${caseNumStr || 'Unspecified'}\nCourt Room: ${courtNameStr || 'Unspecified'}\nDate of Hearing: ${nextDateStr}\nStage of Proceedings: ${caseItem.stage || 'Unspecified'}\n\nPlease reach out to our office to prepare submissions.\n\nWarm regards,\n${senderSuffix}`;
    }
  };

  const handleSendNotification = () => {
    const client = caseItem.clients[selectedClientIndex];
    if (!client) return;

    // Build the message with current Firestore data
    const messageToSend = customMessage || getNotificationMessage(selectedChannel, client);
    const recipientContact = selectedChannel === 'Email' ? client.email : client.mobile;

    const hasContact = recipientContact && recipientContact.trim() !== '';
    const status = hasContact ? 'Sent' : 'Failed';

    // Log detail about event
    console.log(`[Diagnostic] Dispatching simulated notification log parameters: Recipient="${client.name || 'Client'}", Contact="${recipientContact || 'None'}", Channel="${selectedChannel}", Status="${status}"`);

    onLogCommunication(
      selectedChannel, 
      client.name || 'Client', 
      messageToSend, 
      recipientContact || 'No contact details', 
      caseItem.id, 
      client.id || '', 
      status
    );

    if (status === 'Failed') {
      safeAlert(`Failed to send: Missing recipient contact info for ${selectedChannel}. Recipient: ${client.name}`, 'error');
    } else {
      setNotificationSuccess(true);
      setTimeout(() => setNotificationSuccess(false), 3000);
    }
    setCustomMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-900/60 backdrop-blur-sm" id="case-detail-modal-root">
      <div className="bg-surface rounded-2xl border border-slate-100 shadow-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
        
        {/* Modal Top Brand bar */}
        <div className="bg-ink-900 text-white px-6 py-4 flex items-center justify-between border-b border-ink-800">
          <div className="flex items-center gap-2.5">
            <span className="p-1 px-2 rounded-md bg-amber-500 font-mono text-xs font-bold text-slate-950">
              {caseItem.caseNumber}
            </span>
            <h3 className="font-sans font-bold text-sm leading-none truncate max-w-[400px]">
              {caseItem.title}
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 hover:bg-ink-800 transition-colors"
            id="close-modal-header-btn"
          >
            <X size={18} />
          </button>
        </div>

        {/* Info Strip */}
        <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium text-slate-700">
              <MapPin size={13} className="text-amber-500" />
              {caseItem.courtName}
            </span>
            <span className="bg-slate-200/60 px-2 py-0.5 rounded text-[10px] font-sans font-bold text-slate-600">
              {caseItem.category}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={13} />
              Next Date: <span className="font-mono font-bold text-slate-900">{caseItem.nextDate || 'None'}</span>
            </span>
            <span className="bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded text-[10px]">
              Stage: {caseItem.stage}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Status:</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
              caseItem.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}>
              {caseItem.status}
            </span>
            {!caseItem.status.startsWith('Disposed') && (
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('cdp-open-ecourts-sync', { detail: { caseId: caseItem.id } }))}
                id="header-ecourts-update-btn"
                title={caseItem.cnrNumber ? `Look up CNR ${caseItem.cnrNumber} on eCourts` : 'Add a CNR to this case to look it up on eCourts'}
                className="ml-2 px-2.5 py-1 rounded border border-amber-300 text-amber-700 hover:bg-amber-50 font-semibold text-[10px] transition-all flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>Update from eCourts</span>
              </button>
            )}
            {!caseItem.status.startsWith('Disposed') && (
              <button
                onClick={() => setShowDisposeModal(true)}
                id="header-dispose-case-btn"
                className="ml-2 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[10px] transition-all flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={11} />
                <span>Dispose Case</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Buttons bar */}
        <div className="flex border-b border-slate-100 bg-surface">
          {[
            { id: 'details', label: 'Full Case Dossier', icon: FileText },
            { id: 'trail', label: 'Hearing History & New Schedule', icon: History },
            { id: 'info', label: 'Case Metadata Details', icon: Edit2 },
            { id: 'clients', label: 'Client Contact Panel', icon: User },
            { id: 'docs', label: 'Document Vault', icon: Paperclip },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                id={`modal-tab-${tab.id}`}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setEditingBasic(false);
                }}
                className={`flex items-center gap-1.5 px-6 py-3 text-xs font-semibold border-b-2 transition-all ${
                  activeTab === tab.id
                    ? 'border-amber-500 text-amber-600 bg-amber-50/10'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/50'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main core view sections (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">

          {/* TAB 0: Full Case Dossier (Read-Only) */}
          {activeTab === 'details' && (
            <div className="space-y-6" id="modal-tab-details-content">
              {/* Main Info Card */}
              <div className="bg-surface rounded-xl border border-slate-150 shadow-sm overflow-hidden">
                <div className="px-5 py-4 bg-ink-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText size={16} className="text-amber-400" />
                    <span className="font-sans font-bold text-xs uppercase tracking-wider text-slate-200">Judicial Record Dossier</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Read-Only</span>
                </div>
                
                {caseItem.status.startsWith('Disposed') && (
                  <div className="bg-slate-100 border-b border-b-slate-200 p-4 flex items-start gap-3">
                    <div className="p-1.5 bg-slate-200 text-slate-700 rounded-lg">
                      <AlertCircle size={16} />
                    </div>
                    <div>
                      <h5 className="font-sans font-bold text-slate-900 text-xs">Case Disposed Accounted</h5>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        This case was disposed on <span className="font-mono font-bold text-slate-900">{caseItem.disposedDate || 'N/A'}</span> with outcome: <span className="font-semibold text-amber-805">{caseItem.status}</span>.
                      </p>
                      {caseItem.disposalRemarks && (
                        <p className="text-[11px] text-slate-600 mt-1 bg-surface p-2 border border-slate-200 rounded italic">
                          <strong>Explanatory Remarks:</strong> {caseItem.disposalRemarks}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="p-5 grid gap-4 grid-cols-1 md:grid-cols-3">
                  
                  {/* Field 1: Case Number */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Case Number / Reference</span>
                    <p className="font-mono font-bold text-slate-900 text-sm">{caseItem.caseNumber || 'N/A'}</p>
                  </div>
                  
                  {/* Field 2: Case Type */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Case Type / Category</span>
                    <p className="font-sans font-semibold text-slate-800 text-xs">{caseItem.category || 'N/A'}</p>
                  </div>

                  {/* Field 3: Court / Forum */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Courtroom / Forum Venue</span>
                    <p className="font-sans font-semibold text-slate-800 text-xs truncate" title={caseItem.courtName}>{caseItem.courtName || 'N/A'}</p>
                    <p className="text-[9px] font-mono text-slate-400 uppercase">{caseItem.courtType}</p>
                  </div>

                  {/* Field 4: Petitioner */}
                  {(() => {
                    const { petitioner, respondent } = (() => {
                      let p = caseItem.petitioner || '';
                      let r = caseItem.respondent || '';
                      if (!p || !r) {
                        const parts = caseItem.title.split(/\s+[vV][sS]\.?\s+/);
                        if (parts.length >= 2) {
                          if (!p) p = parts[0].trim();
                          if (!r) r = parts[1].trim();
                        } else {
                          if (!p) p = caseItem.title;
                          if (!r) r = 'Respondent';
                        }
                      }
                      return { petitioner: p, respondent: r };
                    })();

                    return (
                      <>
                        <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Petitioner / Complainant</span>
                          <p className="font-sans font-semibold text-slate-800 text-xs truncate" title={petitioner}>{petitioner}</p>
                        </div>
                        
                        <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Respondent / Defendant</span>
                          <p className="font-sans font-semibold text-slate-800 text-xs truncate" title={respondent}>{respondent}</p>
                        </div>
                      </>
                    );
                  })()}

                  {/* Field 6: Judge Name */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Presiding Judge / Magistrate</span>
                    <p className="font-sans font-semibold text-slate-800 text-xs">{caseItem.judgeName || 'Not Assigned'}</p>
                  </div>

                  {/* Field 7: Previous Date */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Previous Hearing Date</span>
                    <p className="font-mono font-medium text-slate-600 text-xs">{caseItem.previousDate || 'None'}</p>
                  </div>

                  {/* Field 8: Next Date */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Next Scheduled Hearing</span>
                    <p className="font-mono font-bold text-emerald-700 text-xs">{caseItem.nextDate || 'Not Scheduled'}</p>
                  </div>

                  {/* Field 9: Stage of Case */}
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Current Case Stage</span>
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                        {caseItem.stage}
                      </span>
                    </div>
                  </div>

                </div>

                {/* Field 10: Remarks */}
                <div className="px-5 pb-5 pt-1 border-t border-slate-50">
                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Brief Advocate Case Remarks</span>
                    <p className="text-slate-700 text-xs whitespace-pre-wrap">{caseItem.remarks || 'No detailed comments added yet'}</p>
                  </div>
                </div>

              </div>

              {/* Field 11: Full Hearing History list inside Dossier */}
              <div className="bg-surface rounded-xl border border-slate-150 p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <History size={16} className="text-slate-500" />
                  <h4 className="font-sans font-bold text-slate-900 text-sm">Chronological Hearing History Ledger</h4>
                </div>

                <div className="relative pl-6 border-l-2 border-slate-200 space-y-4">
                  {/* Current State representation in ledger */}
                  <div className="relative group text-slate-800">
                    <span className="absolute -left-[30px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white font-mono text-[9px] font-bold shadow-sm">★</span>
                    <div className="bg-amber-50/30 p-3.5 rounded-lg border border-amber-150 shadow-xs space-y-2">
                      <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wide text-amber-800">
                        <span>Current Active Scheduling</span>
                        <span className="bg-amber-100 px-1.5 py-0.5 rounded">Active Position</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase">Current Stage</span>
                          <p className="font-semibold text-slate-800">{caseItem.stage || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase">Target Next Hearing</span>
                          <p className="font-mono font-bold text-emerald-800">{caseItem.nextDate || 'None'}</p>
                        </div>
                      </div>
                      {caseItem.remarks && (
                        <p className="mt-1 p-2 bg-surface rounded border border-amber-100 text-[11px] text-slate-700">
                          <span className="font-semibold text-slate-400">Remarks:</span> {caseItem.remarks}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* subcollection history map */}
                  {loadingHistory ? (
                    <div className="py-4 text-center text-xs text-slate-400 italic">
                      Loading historic entries...
                    </div>
                  ) : subcollectionHistory.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400 italic">
                      No older trial progression recorded in historical subcollection database. Next Date modifications are logged here.
                    </div>
                  ) : (
                    <>
                      {subcollectionHistory.slice(0, 2).map((hist, idx) => (
                        <div key={hist.id} className="relative group text-slate-800">
                          <span className="absolute -left-[20px] top-1 flex h-2 w-2 items-center justify-center rounded-full bg-slate-400 group-hover:bg-amber-500 transition-colors" />
                          <div className="space-y-1.5 bg-slate-50/50 hover:bg-slate-50 p-3 rounded-lg border border-slate-100 shadow-xs transition-all">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                              <span>SESSION #{subcollectionHistory.length - idx}</span>
                              <span>{hist.createdAt instanceof Date ? hist.createdAt.toLocaleDateString() : 'Recorded'}</span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 text-xs border-b border-slate-100 pb-1.5 mb-1.5">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Previous Date</span>
                                <p className="font-mono font-medium text-slate-600">{hist.previousDate || 'None'}</p>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Moved Next Date</span>
                                <p className="font-mono font-bold text-emerald-700">{hist.nextDate || 'None'}</p>
                              </div>
                            </div>

                            <div className="space-y-1 text-xs">
                              <p><span className="font-semibold text-slate-500">Bench:</span> <span className="text-slate-800">{hist.judgeName || 'Not Assigned'}</span></p>
                              <p><span className="font-semibold text-slate-500">Stage:</span> <span className="bg-slate-100 text-slate-800 px-1 rounded text-[10px] inline-block font-sans">{hist.stageOfCase || 'N/A'}</span></p>
                              {hist.remarks && (
                                <p className="mt-1 p-2 bg-surface/70 rounded border border-slate-100 text-[11px] text-slate-700">
                                  <span className="font-bold text-slate-500">Remarks:</span> {hist.remarks}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      <p className="text-[10px] text-slate-300 italic text-center pt-1">
                        Showing last 2 past hearings · older entries auto-removed
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: Progression Trail / Automatic Date Movement Form */}
          {activeTab === 'trail' && (
            <div className="grid gap-6 md:grid-cols-12 items-start" id="modal-tab-trail-content">
              
              {/* Left Column: Form to update next Date (Date Movement) */}
              <div className="md:col-span-5 bg-surface rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="font-sans font-bold text-slate-900 text-sm">Add Hearing Session</h4>
                  <p className="text-[11px] text-slate-400">Triggers Automatic Next Date Movement</p>
                </div>

                <form onSubmit={handleHearingUpdate} className="space-y-4">
                  {/* Current Active Info Alert */}
                  <div className="p-3 rounded-lg bg-indigo-50/40 border border-indigo-100 flex gap-2 text-xs text-indigo-950">
                    <History size={15} className="shrink-0 text-indigo-500 mt-0.5" />
                    <div>
                      <p className="font-semibold">Workflow Movement:</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Old Date (<span className="font-mono font-semibold text-indigo-600">{caseItem.nextDate}</span>) will shift to <span className="font-semibold">Previous Date</span>.
                      </p>
                    </div>
                  </div>

                  {/* Newly proposed Next Date */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Newly Proposed Next Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      id="input-next-date"
                      required
                      min={caseItem.nextDate} // Next hearing should logically be after or on previous next date
                      value={nextDateInput}
                      onChange={(e) => setNextDateInput(e.target.value)}
                      className="w-full p-2 text-xs bg-surface border border-slate-200 rounded-lg focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Updated stage */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Update Stage of Proceedings
                    </label>
                    <select
                      id="input-stage"
                      value={stageInput}
                      onChange={(e) => setStageInput(e.target.value)}
                      className="w-full p-2 text-xs bg-surface border border-slate-200 rounded-lg focus:ring-1 focus:ring-amber-500"
                    >
                      {HEARING_STAGES.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>

                  {/* Stage-wise hints for remarks */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Official Court remarks of today's hearing
                    </label>
                    <textarea
                      id="input-remarks"
                      rows={2}
                      placeholder="e.g., Complainant witness cross done; Adjourned on defendant motion..."
                      value={remarksInput}
                      onChange={(e) => setRemarksInput(e.target.value)}
                      className="w-full p-2 text-xs bg-surface border border-slate-200 rounded-lg focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Internal Notes */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Internal Advocate Notes for next date prep
                    </label>
                    <textarea
                      id="input-internal-notes"
                      rows={2}
                      placeholder="e.g., Draft summon for bank executive; bring registry duplicate receipts..."
                      value={internalNotesInput}
                      onChange={(e) => setInternalNotesInput(e.target.value)}
                      className="w-full p-2 text-xs bg-surface border border-slate-200 rounded-lg focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {hearingError && (
                    <div className="flex items-center gap-1 text-xs text-rose-600 font-semibold bg-rose-50 p-2 rounded">
                      <AlertCircle size={14} />
                      <span>{hearingError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    id="submit-hearing-btn"
                    className="w-full bg-ink-900 hover:bg-ink-800 text-slate-50 text-xs font-bold py-2 px-4 rounded-lg shadow transition-all flex items-center justify-center gap-1.5"
                  >
                    <FileCheck size={14} className="text-amber-400" />
                    <span>Apply Hearing Date Movement</span>
                  </button>
                </form>
              </div>

              {/* Right Column: Historical progression timeline list */}
              <div className="md:col-span-7 bg-surface rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="font-sans font-bold text-slate-900 text-sm animate-pulse-slow">Hearing History (Read-Only)</h4>
                  <p className="text-[11px] text-slate-400">Secure chronological record of all previous hearing sessions and outcomes</p>
                </div>

                <div className="relative border-l border-slate-200 pl-4 ml-2 space-y-6 max-h-[480px] overflow-y-auto pr-2">
                  {/* Current Next hearing scheduled placeholder */}
                  <div className="relative">
                    <span className="absolute -left-[21px] top-1.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-amber-500 ring-4 ring-amber-100 animate-pulse" />
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-amber-600 pb-0.5">
                          ACTIVE NEXT HEARING DATE: {caseItem.nextDate || 'None Scheduled'}
                        </span>
                        <span className="text-[10px] font-mono font-bold bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded">
                          CURRENT STAGE
                        </span>
                      </div>
                      <p className="text-slate-800 font-bold text-xs">Stage: {caseItem.stage}</p>
                      {caseItem.remarks && (
                        <p className="text-slate-600 text-xs bg-slate-50 p-2 rounded border border-slate-100">
                          <span className="font-semibold text-slate-700">Remarks:</span> {caseItem.remarks}
                        </p>
                      )}
                      {caseItem.internalNotes && (
                        <p className="text-slate-500 text-[11px] italic">
                          <span className="font-semibold text-slate-700 not-italic">Internal:</span> {caseItem.internalNotes}
                        </p>
                      )}
                    </div>
                  </div>

                   {/* Map over previous hearing history saved in the subcollection */}
                  {loadingHistory ? (
                    <div className="py-4 text-center text-xs text-slate-400 italic">
                      Loading secure chronological date ledger...
                    </div>
                  ) : subcollectionHistory.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400 italic">
                      No older historical sessions registered yet. New dates submitted above will accumulate here.
                    </div>
                  ) : (
                    <>
                      {subcollectionHistory.slice(0, 2).map((hist, idx) => (
                        <div key={hist.id} className="relative group text-slate-800">
                          <span className="absolute -left-[20px] top-1 flex h-2 w-2 items-center justify-center rounded-full bg-slate-400 group-hover:bg-amber-500 transition-colors" />
                          <div className="space-y-1.5 bg-slate-50/50 hover:bg-slate-50 p-3 rounded-lg border border-slate-100 shadow-xs transition-all">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                              <span>SESSION #{subcollectionHistory.length - idx}</span>
                              <span className="font-semibold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
                                Added: {hist.createdAt instanceof Date ? hist.createdAt.toLocaleDateString() + ' ' + hist.createdAt.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Verified'}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 text-xs border-b border-slate-100 pb-1.5 mb-1.5">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Prev Hearing Date</span>
                                <p className="font-mono font-medium text-slate-600">{hist.previousDate || 'None'}</p>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Next Hearing Date</span>
                                <p className="font-mono font-bold text-emerald-700">{hist.nextDate || 'None'}</p>
                              </div>
                            </div>

                            <div className="space-y-1 text-xs">
                              <p><span className="font-semibold text-slate-500">Presiding Bench:</span> <span className="text-slate-800 font-medium">{hist.judgeName || 'Not Assigned'}</span></p>
                              <p><span className="font-semibold text-slate-500">Party Names:</span> <span className="text-slate-800 font-medium">{hist.partyName || caseItem.title}</span></p>
                              <p><span className="font-semibold text-slate-500">Case Stage:</span> <span className="bg-amber-100 text-amber-900 border border-amber-200/40 px-1.5 py-0.25 rounded text-[10px] font-bold inline-block">{hist.stageOfCase || 'N/A'}</span></p>
                              {hist.remarks && (
                                <p className="mt-1 p-2 bg-surface/70 rounded border border-slate-100 text-[11px] text-slate-700">
                                  <span className="font-semibold text-slate-500">Ruling Remarks:</span> {hist.remarks}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      <p className="text-[10px] text-slate-300 italic text-center pt-1">
                        Showing last 2 past hearings · older entries auto-removed
                      </p>
                    </>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: Case Information (Editable) */}
          {activeTab === 'info' && (
            <div className="bg-surface rounded-xl border border-slate-100 shadow-sm p-6 space-y-6" id="modal-tab-info-content">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-sans font-bold text-slate-900 text-sm">Metadata & Jurisdiction Configuration</h4>
                  <p className="text-[11px] text-slate-400">Configure core file listings and official categorization</p>
                </div>
                {!editingBasic ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingBasic(true)}
                      id="edit-caseinfo-btn"
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-amber-600 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:border-amber-200 bg-surface cursor-pointer"
                    >
                      <Edit2 size={13} />
                      <span>Edit Metadata</span>
                    </button>
                    {!caseItem.status.startsWith('Disposed') && (
                      <button
                        onClick={() => setShowDisposeModal(true)}
                        id="dispose-case-trigger-btn"
                        className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-400 text-xs font-semibold px-3 py-1.5 rounded-lg border border-red-200 hover:border-red-300 bg-red-50/20 cursor-pointer"
                      >
                        <Trash2 size={13} className="text-rose-400" />
                        <span>Dispose Case</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingBasic(false);
                        // reset states
                        setTitle(caseItem.title);
                        setCaseNumber(caseItem.caseNumber);
                        setYear(caseItem.year);
                        setCourtName(caseItem.courtName);
                        setJudgeNameInput(caseItem.judgeName && caseItem.judgeName !== 'Not Assigned' ? caseItem.judgeName : '');
                        setCourtType(caseItem.courtType);
                        setCategory(caseItem.category);
                        setStatus(caseItem.status);
                        setAdvocateNotes(caseItem.advocateNotes);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveBasic}
                      id="save-caseinfo-btn"
                      className="inline-flex items-center gap-1.5 bg-ink-900 hover:bg-ink-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                    >
                      <Save size={13} />
                      <span>Save Changes</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Case Title */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Case Title (Parties)</label>
                  {editingBasic ? (
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full p-2 text-xs border rounded focus:ring-1 focus:ring-amber-500 bg-slate-50"
                    />
                  ) : (
                    <p className="text-sm font-bold text-slate-900 bg-slate-50/50 p-2 rounded">{caseItem.title}</p>
                  )}
                </div>

                {/* Case Number */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Case Number</label>
                  {editingBasic ? (
                    <>
                      <input
                        type="text"
                        value={caseNumber}
                        onChange={(e) => setCaseNumber(e.target.value)}
                        className="w-full p-2 text-xs border rounded focus:ring-1 focus:ring-amber-500"
                      />
                      <p className="text-[11px] text-amber-600 font-mono font-medium mt-1">
                        {getFormatHint(category)}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-mono font-bold bg-slate-100 p-2 rounded inline-block">{caseItem.caseNumber}</p>
                  )}
                </div>

                {/* Filing Year */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Year of Filing</label>
                  {editingBasic ? (
                    <input
                      type="number"
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      className="w-full p-2 text-xs border rounded focus:ring-1 focus:ring-amber-500"
                    />
                  ) : (
                    <p className="text-xs text-slate-800 p-2">{caseItem.year}</p>
                  )}
                </div>

                {/* Court Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Courtroom Name / bench</label>
                  {editingBasic ? (
                    <input
                      type="text"
                      value={courtName}
                      onChange={(e) => setCourtName(e.target.value)}
                      className="w-full p-2 text-xs border rounded focus:ring-1 focus:ring-amber-500"
                    />
                  ) : (
                    <p className="text-xs font-semibold text-slate-850 p-2">{caseItem.courtName}</p>
                  )}
                </div>

                {/* Presiding Judge Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Presiding Judge Name</label>
                  {editingBasic ? (
                    <input
                      type="text"
                      className="w-full p-2 text-xs border rounded focus:ring-1 focus:ring-amber-500"
                      value={judgeNameInput}
                      onChange={(e) => setJudgeNameInput(e.target.value)}
                    />
                  ) : (
                    <p className="text-xs text-slate-850 font-medium p-2">{caseItem.judgeName && caseItem.judgeName !== 'Not Assigned' ? caseItem.judgeName : 'Not Assigned'}</p>
                  )}
                </div>

                {/* Court Type */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Court Type</label>
                  {editingBasic ? (
                    <select
                      value={courtType}
                      onChange={(e) => setCourtType(e.target.value as CourtType)}
                      className="w-full p-2 text-xs border rounded focus:ring-1 bg-surface"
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
                  ) : (
                    <p className="text-xs text-slate-600 p-2">{caseItem.courtType}</p>
                  )}
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Practice Category</label>
                  {editingBasic ? (
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CaseCategory)}
                      className="w-full p-2 text-xs border rounded focus:ring-1 bg-surface"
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
                  ) : (
                    <p className="text-xs text-slate-600 p-2">{caseItem.category}</p>
                  )}
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Active Status</label>
                  {editingBasic ? (
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as CaseStatus)}
                      className="w-full p-2 text-xs border rounded focus:ring-1"
                    >
                      <option value="Active">Active</option>
                      <option value="Disposed">Disposed</option>
                      <option value="Stayed">Stayed</option>
                      <option value="Settled">Settled</option>
                      <option value="Withdrawn">Withdrawn</option>
                    </select>
                  ) : (
                    <p className="text-xs text-slate-600 p-2">{caseItem.status}</p>
                  )}
                </div>

                {/* Advocate notes detailed */}
                <div className="sm:col-span-2 space-y-1 mt-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Important Case brief & notes</label>
                  {editingBasic ? (
                    <textarea
                      rows={4}
                      value={advocateNotes}
                      onChange={(e) => setAdvocateNotes(e.target.value)}
                      className="w-full p-2 text-xs border rounded focus:ring-1 focus:ring-amber-500"
                    />
                  ) : (
                    <div className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-lg border border-slate-100 whitespace-pre-wrap leading-relaxed">
                      {caseItem.advocateNotes || 'No notes added to case folder yet.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Client Contact Panel & Notification Simulation */}
          {activeTab === 'clients' && (
            <div className="grid gap-6 md:grid-cols-12 items-start" id="modal-tab-clients-content">
              
              {/* Left side: Clients Profiles list in Case */}
              <div className="md:col-span-6 bg-surface rounded-xl border border-slate-100 shadow-sm p-5 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <h4 className="font-sans font-bold text-slate-900 text-sm">Associated Case Clients</h4>
                    <p className="text-[11px] text-slate-400">Multiple client profiles are supported</p>
                  </div>
                  <button
                    onClick={() => setShowAddClientForm(!showAddClientForm)}
                    id="add-subclient-btn"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:text-amber-700 hover:underline"
                  >
                    <Plus size={11} className="stroke-[3]" />
                    <span>Attach Client</span>
                  </button>
                </div>

                {showAddClientForm && (
                  <form onSubmit={handleAddClient} className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-3">
                    <h5 className="text-xs font-bold text-slate-700">Add client details:</h5>
                    <div className="grid gap-2 grid-cols-2">
                      <div className="col-span-2 space-y-1">
                        <input
                          type="text"
                          required
                          placeholder="Client Name *"
                          value={newClientName}
                          onChange={(e) => setNewClientName(e.target.value)}
                          className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
                        />
                      </div>
                      <div className="space-y-1">
                        <input
                          type="text"
                          required
                          placeholder="Mobile Number *"
                          value={newClientMobile}
                          onChange={(e) => setNewClientMobile(e.target.value)}
                          className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
                        />
                      </div>
                      <div className="space-y-1">
                        <input
                          type="text"
                          placeholder="Alternate Mobile"
                          value={newClientAltMobile}
                          onChange={(e) => setNewClientAltMobile(e.target.value)}
                          className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
                        />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <input
                          type="email"
                          placeholder="Email Address"
                          value={newClientEmail}
                          onChange={(e) => setNewClientEmail(e.target.value)}
                          className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
                        />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <textarea
                          placeholder="Residential Address"
                          rows={2}
                          value={newClientAddress}
                          onChange={(e) => setNewClientAddress(e.target.value)}
                          className="w-full p-1.5 text-xs bg-surface rounded border border-slate-200"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowAddClientForm(false)}
                        className="p-1 px-2.5 rounded hover:bg-slate-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        id="save-subclient-btn"
                        className="bg-ink-900 text-white font-bold p-1 px-3.5 rounded"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {caseItem.clients.map((client, idx) => (
                    <div 
                      key={client.id}
                      onClick={() => setSelectedClientIndex(idx)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        selectedClientIndex === idx
                          ? 'bg-amber-50/20 border-amber-300 ring-2 ring-amber-500/10'
                          : 'bg-slate-50/50 border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h5 className="font-sans font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <User size={13} className="text-amber-500" />
                          {client.name}
                        </h5>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] uppercase font-mono font-bold bg-slate-100 text-slate-400 px-1.5 py-0.2 rounded">
                            {idx === 0 ? 'Primary Client' : `Client #${idx + 1}`}
                          </span>
                          {caseItem.clients.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteClient(client.id);
                              }}
                              title="Delete this client contact"
                              className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid gap-2 grid-cols-2 mt-3 text-[11px] text-slate-500">
                        <p className="flex items-center gap-1 truncate" title={`Call: ${client.mobile}`}>
                          <Phone size={11} className="text-slate-400" />
                          {client.mobile} {client.altMobile ? `/ ${client.altMobile}` : ''}
                        </p>
                        <p className="flex items-center gap-1 truncate" title={`Mail: ${client.email}`}>
                          <Mail size={11} className="text-slate-400" />
                          {client.email || 'No email attached'}
                        </p>
                        {client.address && (
                          <p className="col-span-2 text-[10px] bg-surface p-1.5 rounded text-slate-400 whitespace-pre-line border border-slate-100">
                            {client.address}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Side: Dispatch Communications panel (PRD Section 10) */}
              <div className="md:col-span-6 bg-surface rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="font-sans font-bold text-slate-900 text-sm">Client Notification Dispatcher</h4>
                  <p className="text-[11px] text-slate-400">Instantly reminders based on configured rules</p>
                </div>

                {caseItem.clients.length === 0 ? (
                  <p className="text-slate-400 text-xs italic py-6 text-center">Add a client profile to dispatch reminders.</p>
                ) : (
                  <div className="space-y-4">
                    {/* Channel selection */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-600">Select Dispatch Channel</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'SMS', label: 'SMS Carrier' },
                          { id: 'WhatsApp', label: 'WhatsApp API' },
                          { id: 'Email', label: 'Mail Server' }
                        ].map(ch => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              setSelectedChannel(ch.id as any);
                              setCustomMessage('');
                            }}
                            className={`p-2 rounded-lg text-xs font-semibold border transition-all ${
                              selectedChannel === ch.id
                                ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {ch.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Pre-generated template view */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-600">Generated Message (Draft)</label>
                        <button
                          type="button"
                          onClick={() => setCustomMessage(
                            getNotificationMessage(selectedChannel, caseItem.clients[selectedClientIndex])
                          )}
                          className="text-[10px] font-bold text-blue-600 hover:underline"
                        >
                          Load Default Template
                        </button>
                      </div>
                      
                      <textarea
                        rows={5}
                        value={customMessage || getNotificationMessage(selectedChannel, caseItem.clients[selectedClientIndex])}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        placeholder="Write custom reminder message..."
                        className="w-full p-2.5 text-xs border border-slate-200 bg-slate-50 rounded-lg focus:bg-surface focus:ring-1 focus:ring-amber-500"
                      />
                    </div>

                    {notificationSuccess && (
                      <div className="flex items-center gap-1.5 p-2 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs rounded font-semibold transition-all">
                        <CheckCircle size={14} className="text-emerald-500" />
                        <span>Simulated notification logged & dispatched successfully!</span>
                      </div>
                    )}

                    <button
                      type="button"
                      id="dispatch-notif-btn"
                      onClick={handleSendNotification}
                      className="w-full bg-ink-900 hover:bg-ink-800 text-slate-50 text-xs font-bold py-2 px-4 rounded-lg shadow flex items-center justify-center gap-2"
                    >
                      <Send size={13} />
                      <span>Dispatch {selectedChannel} Alert Preview</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Document Vault */}
          {activeTab === 'docs' && (
            <div className="bg-surface rounded-xl border border-slate-100 shadow-sm p-6 space-y-5" id="modal-tab-docs-content">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-sans font-bold text-slate-900 text-sm">Document Management Vault</h4>
                  <p className="text-[11px] text-slate-400">Attach Plaints, Written Statements, Orders, and Judgments</p>
                </div>
              </div>

              {/* Add New Document Form */}
              <form onSubmit={handleAddDoc} className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-150">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase">1. Select Physical File</label>
                    <input
                      id="real-file-upload-input"
                      type="file"
                      required
                      accept=".pdf,.png,.jpg,.jpeg,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedRealFile(file);
                        if (file) {
                          // Clean extensions and populate title recommendation
                          const baseName = file.name.replace(/\.[^/.]+$/, "");
                          setDocNameInput(baseName);
                          setDocTypeInput(file.type || 'application/pdf');
                        }
                      }}
                      className="w-full p-1 text-xs bg-surface rounded border border-slate-200 cursor-pointer text-slate-600 font-mono"
                    />
                    <p className="text-[10px] text-slate-400">Accepted formats: PDF, PNG, JPG, DOCX (Max: 800KB)</p>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase">2. Document Legal Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Plaint Copy, Written Objection, Bail Application Detail"
                      value={docNameInput}
                      onChange={(e) => setDocNameInput(e.target.value)}
                      className="w-full p-2 text-xs bg-surface rounded border border-slate-200 text-slate-800 font-sans"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    id="save-metadata-doc-btn"
                    className="px-6 py-2 bg-blue-600 hover:bg-[#5C9E7B] text-white text-xs font-bold rounded-lg shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Upload & Backup to Firebase</span>
                  </button>
                </div>
              </form>

              {/* Documents Tree List */}
              <div className="space-y-2 mt-4">
                {caseItem.documents.length === 0 ? (
                  <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                    <FileCode size={36} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-medium text-slate-500">No official documents uploaded to case folder</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Use the quick uploader above to securely register trial copies.</p>
                  </div>
                ) : (
                  caseItem.documents.map(doc => (
                    <div 
                      key={doc.id}
                      className="p-3 bg-slate-50 hover:bg-slate-100/75 rounded-lg border border-slate-200/50 flex items-center justify-between gap-4 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-surface p-2 rounded-lg text-slate-900 border border-slate-200 shrink-0">
                          <FileText size={16} className={doc.type.includes('pdf') ? 'text-rose-500' : 'text-blue-500'} />
                        </div>
                        <div className="overflow-hidden">
                          <p className="font-sans font-semibold text-slate-800 text-xs truncate">{doc.name}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase font-mono">
                            <span>{doc.size}</span>
                            <span>•</span>
                            <span>Uploaded: {doc.uploadedAt}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button 
                          type="button"
                          onClick={() => downloadRealFile(doc)}
                          className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          View/Download
                        </button>
                        <span className="text-slate-200">|</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="text-[11px] text-red-500 hover:text-red-700 font-bold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>

        {/* Modal Bottom Close bar */}
        <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <p className="text-[10px] text-slate-400 font-mono uppercase">
              Internal ID: {caseItem.id}
            </p>
            {onDeleteCase && (
              <button
                type="button"
                id="delete-case-modal-btn"
                onClick={() => setShowDeleteCaseModal(true)}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Delete Case</span>
              </button>
            )}
          </div>
          <button
            type="button"
            id="close-modal-bottom-btn"
            onClick={onClose}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-5 py-2 rounded-lg transition-all cursor-pointer"
          >
            Close Sheet
          </button>
        </div>

        {/* Delete Case Confirmation Modal Dialog */}
        {showDeleteCaseModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-ink-950/70 backdrop-blur-xs shadow-2xl animate-in fade-in" id="delete-case-modal-overlay">
            <div className="bg-surface rounded-xl border border-slate-200 w-full max-w-md overflow-hidden shadow-2xl">
              <div className="bg-rose-600 text-white px-5 py-3.5 flex items-center justify-between">
                <span className="font-sans font-bold text-sm flex items-center gap-2">
                  <Trash2 size={16} />
                  <span>Delete Case Permanently</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowDeleteCaseModal(false)}
                  className="text-white/80 hover:text-white rounded-lg p-1 hover:bg-rose-500 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="p-5 space-y-4 font-sans text-xs">
                <p className="text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete <strong>{caseItem.caseNumber} ({caseItem.title})</strong>?
                </p>
                <p className="text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200/50">
                  ⚠️ This will permanently remove the case, all associated hearing history records, and communication logs. This action cannot be undone.
                </p>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteCaseModal(false)}
                    disabled={isDeletingCase}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isDeletingCase}
                    onClick={async () => {
                      if (onDeleteCase) {
                        try {
                          setIsDeletingCase(true);
                          await onDeleteCase(caseItem.id);
                          setShowDeleteCaseModal(false);
                          onClose();
                        } catch (err: any) {
                          console.error("Error deleting case:", err);
                          safeAlert("Failed to delete case: " + (err?.message || err), "error");
                        } finally {
                          setIsDeletingCase(false);
                        }
                      }
                    }}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg transition-colors shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    {isDeletingCase ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dispose Case Custom Modal Dialog */}
        {showDisposeModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink-950/60 backdrop-blur-xs shadow-2xl animate-in fade-in" id="dispose-case-dialog-overlay">
            <div className="bg-surface rounded-xl border border-slate-200 w-full max-w-md overflow-hidden shadow-2xl">
              <div className="bg-ink-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-ink-800">
                <span className="font-sans font-bold text-sm">Dispose Case Registry</span>
                <button
                  type="button"
                  onClick={() => setShowDisposeModal(false)}
                  className="text-slate-400 hover:text-white rounded-lg p-1 hover:bg-ink-800 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleDisposeCaseSubmit} className="p-5 space-y-4 font-sans">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Are you sure you want to dispose <strong>{caseItem.caseNumber} ({caseItem.title})</strong>? Disposed matters are archived and excluded from active and overdue checks.
                </p>
                
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">Reason / Outcome</label>
                  <select
                    value={disposalReason}
                    id="disposal-outcome-dropdown"
                    onChange={(e) => setDisposalReason(e.target.value)}
                    className="w-full p-2 text-xs bg-slate-50 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-sans font-semibold"
                  >
                    <option value="Judgment Given">Judgment Given</option>
                    <option value="Dismissed">Dismissed</option>
                    <option value="Withdrawn">Withdrawn</option>
                    <option value="Settled">Settled</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">Disposal Remarks (Optional)</label>
                  <textarea
                    value={disposalRemarks}
                    id="disposal-remarks-textarea"
                    onChange={(e) => setDisposalRemarks(e.target.value)}
                    placeholder="Enter final remarks or disposal details..."
                    rows={3}
                    className="w-full p-2 text-xs bg-slate-50 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-sans"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowDisposeModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-705 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="confirm-disposal-btn"
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    Confirm Disposal
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
