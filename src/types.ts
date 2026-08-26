export type CourtType = string;

export type CaseCategory = string;

export type CaseStatus = 'Active' | 'Disposed' | 'Stayed' | 'Settled' | 'Withdrawn' | string;

export interface ClientInfo {
  id: string;
  name: string;
  mobile: string;
  altMobile: string;
  email: string;
  address: string;
}

export interface HearingEntry {
  id: string;
  previousDate: string; // YYYY-MM-DD
  nextDate: string;     // YYYY-MM-DD
  stage: string;
  remarks: string;
  internalNotes: string;
}

export interface CaseDoc {
  id: string;
  name: string;
  type: string;
  uploadedAt: string;
  size: string;
  fileUrl?: string; // or base64
}

export interface CommLog {
  id: string;
  timestamp: string;
  channel: 'SMS' | 'WhatsApp' | 'Email';
  recipientName: string;
  recipientContact: string;
  message: string;
  status: 'Sent' | 'Failed' | 'Scheduled' | string;
  caseId?: string;
  clientId?: string;
}

export interface Case {
  id: string;
  title: string;          // Party A Vs Party B
  caseNumber: string;
  year: number;
  courtName: string;
  courtType: CourtType;
  category: CaseCategory;
  clients: ClientInfo[];
  advocateNotes: string;
  status: CaseStatus;
  
  // Current hearing details
  previousDate: string;   // YYYY-MM-DD
  nextDate: string;       // YYYY-MM-DD
  stage: string;
  remarks: string;
  internalNotes: string;
  judgeName?: string;
  
  // History of hearings
  hearingHistory: HearingEntry[];
  
  // Documents
  documents: CaseDoc[];

  // Optional decision fields for imported records
  decisionDate?: string;
  dateOfDecision?: string;
  date_of_decision?: string;

  // Additional fields for full detail and disposal mapping
  petitioner?: string;
  respondent?: string;
  disposedDate?: string;
  disposalRemarks?: string;
  cnrNumber?: string;

  // Database tracking fields
  userId?: string;
  createdAt?: any;
}

export interface NotificationSettings {
  reminderDays: {
    sevenDays: boolean;
    threeDays: boolean;
    oneDay: boolean;
    onDate: boolean;
  };
  enabledChannels: {
    sms: boolean;
    whatsapp: boolean;
    email: boolean;
  };
  advocateName: string;
  advocateEmail: string;
  advocateMobile: string;
  emailRemindersEnabled?: boolean;
}

// Helper to get today's date in strict DD-MM-YYYY format
export function getTodayDDMMYYYY(): string {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

// Helper to get tomorrow's date in strict DD-MM-YYYY format
export function getTomorrowDDMMYYYY(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

// Helper to convert any Date string into strict DD-MM-YYYY format
export function normalizeDateToDDMMYYYY(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  
  // Try matching DD-MM-YYYY (or D-M-YYYY, etc.)
  const ddmmyyyyMatch = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (ddmmyyyyMatch) {
    const day = ddmmyyyyMatch[1].padStart(2, '0');
    const month = ddmmyyyyMatch[2].padStart(2, '0');
    const year = ddmmyyyyMatch[3];
    return `${day}-${month}-${year}`;
  }
  
  // Try matching YYYY-MM-DD (or YYYY-M-D, etc.)
  const yyyymmddMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (yyyymmddMatch) {
    const year = yyyymmddMatch[1];
    const month = yyyymmddMatch[2].padStart(2, '0');
    const day = yyyymmddMatch[3].padStart(2, '0');
    return `${day}-${month}-${year}`;
  }

  // Fallback to JS Date parse
  const parsed = Date.parse(trimmed);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }
  
  return trimmed; // Return raw if unparseable
}

// Convert DD-MM-YYYY string to Date object for proper chronological comparison
export function parseDDMMYYYY(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
  return new Date(year, month, day);
}

// Helper: Check if a date string is in the past compared to the current real date
export function isDateBeforeToday(dateStr: string | undefined): boolean {
  if (!dateStr) return false;
  const normalized = normalizeDateToDDMMYYYY(dateStr);
  const targetDate = parseDDMMYYYY(normalized);
  if (!targetDate) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return targetDate.getTime() < today.getTime();
}

