// eCourts (services.ecourts.gov.in / hcservices.ecourts.gov.in) case-status lookup by CNR.
//
// The official portals require a CAPTCHA for every search, so the desktop app opens the
// official page, fills in the CNR, and the advocate types only the CAPTCHA. The app then
// reads the result table on the page and updates the case. No CAPTCHA is solved by software.

import { Case, HearingEntry, getTodayDDMMYYYY, normalizeDateToDDMMYYYY } from '../types';
import { desktop } from './desktop';

export type EcourtsRaw =
  | { status: 'found'; fields: Record<string, string>; url?: string }
  | { status: 'notfound'; message?: string }
  | { status: 'skipped' | 'cancelled' | 'timeout' | 'invalid' | 'unsupported' | 'error'; message?: string };

export interface EcourtsParsed {
  nextDate?: string;        // DD-MM-YYYY
  stage?: string;
  caseStatus?: string;
  judge?: string;
  decisionDate?: string;    // DD-MM-YYYY
  natureOfDisposal?: string;
  disposed: boolean;
  fields: Record<string, string>;
}

export const cleanCnr = (cnr?: string) => (cnr || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
export const isValidCnr = (cnr?: string) => /^[A-Z]{4}\d{12}$/.test(cleanCnr(cnr));
export const isHighCourtCnr = (cnr?: string) => /^[A-Z]{2}HC/.test(cleanCnr(cnr));
export const ecourtsPortalUrl = (cnr?: string) =>
  isHighCourtCnr(cnr)
    ? 'https://hcservices.ecourts.gov.in/hcservices/main.php'
    : 'https://services.ecourts.gov.in/ecourtindia_v6/';

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const pad = (n: number) => String(n).padStart(2, '0');

/** "15th December 2026", "15-12-2026", "15/12/2026", "2026-12-15", "15 Dec, 2026" → "15-12-2026" */
export function parseEcourtsDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = raw.replace(/\s+/g, ' ').trim();
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${pad(+m[3])}-${pad(+m[2])}-${m[1]}`;
  m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return `${pad(+m[1])}-${pad(+m[2])}-${m[3]}`;
  m = s.match(/(\d{1,2})(?:st|nd|rd|th)?[\s\-,]+([A-Za-z]{3,9})[\s\-,]+(\d{4})/);
  if (m) {
    const mon = MONTHS[m[2].toLowerCase().slice(0, m[2].toLowerCase().startsWith('sept') ? 4 : 3)];
    if (mon) return `${pad(+m[1])}-${pad(mon)}-${m[3]}`;
  }
  m = s.match(/([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/);
  if (m) {
    const mon = MONTHS[m[1].toLowerCase().slice(0, 3)];
    if (mon) return `${pad(+m[2])}-${pad(mon)}-${m[3]}`;
  }
  return undefined;
}

function pick(fields: Record<string, string>, patterns: RegExp[]): string | undefined {
  const keys = Object.keys(fields);
  for (const p of patterns) {
    const k = keys.find((key) => p.test(key));
    if (k && fields[k] && fields[k] !== '-' && fields[k].trim()) return fields[k].trim();
  }
  return undefined;
}

export function parseEcourtsFields(fields: Record<string, string>): EcourtsParsed {
  const nextRaw = pick(fields, [/^next hearing date$/i, /^next date/i, /next\s*(hearing)?\s*date/i, /^listing date/i]);
  const decisionRaw = pick(fields, [/^decision date$/i, /date of decision/i, /disposal date/i, /^decided on/i]);
  const caseStatus = pick(fields, [/^case status$/i, /^status$/i]);
  const nature = pick(fields, [/nature of disposal/i, /^disposal nature/i]);
  const stage = pick(fields, [/^case stage$/i, /^stage of case$/i, /^stage$/i, /stage/i]);
  const judge = pick(fields, [/court number and judge/i, /^coram$/i, /^judge$/i, /bench/i]);
  const disposed = !!decisionRaw || /dispos|decided/i.test(caseStatus || '') || !!nature;
  return {
    nextDate: parseEcourtsDate(nextRaw),
    decisionDate: parseEcourtsDate(decisionRaw),
    stage: stage && !/^\d/.test(stage) ? stage.replace(/\s+/g, ' ').slice(0, 80) : undefined,
    caseStatus,
    judge: judge ? judge.replace(/^\d+\s*-\s*/, '').replace(/\s+/g, ' ').slice(0, 120) : undefined,
    natureOfDisposal: nature,
    disposed,
    fields,
  };
}

export type EcourtsOutcome =
  | { kind: 'updated'; updated: Case; summary: string }
  | { kind: 'unchanged'; summary: string }
  | { kind: 'notfound' | 'skipped' | 'cancelled' | 'failed'; summary: string };

/** Turn a parsed eCourts result into the updated case (or say nothing changed). */
export function applyEcourtsResult(c: Case, r: EcourtsParsed): EcourtsOutcome {
  const today = getTodayDDMMYYYY();
  const oldNext = normalizeDateToDDMMYYYY(c.nextDate);
  const note = `Updated from eCourts on ${today}`;

  if (r.disposed) {
    if ((c.status || '').startsWith('Disposed')) return { kind: 'unchanged', summary: 'Already marked disposed' };
    const entry: HearingEntry = {
      id: 'h-' + Date.now(), previousDate: c.previousDate, nextDate: c.nextDate,
      stage: c.stage, remarks: c.remarks, internalNotes: c.internalNotes,
    };
    return {
      kind: 'updated',
      summary: `Disposed${r.decisionDate ? ` on ${r.decisionDate}` : ''}${r.natureOfDisposal ? ` (${r.natureOfDisposal})` : ''}`,
      updated: {
        ...c,
        status: 'Disposed',
        disposedDate: r.decisionDate || c.disposedDate,
        decisionDate: r.decisionDate || c.decisionDate,
        disposalRemarks: r.natureOfDisposal || c.disposalRemarks,
        previousDate: c.nextDate || c.previousDate,
        remarks: `${note}: disposed${r.natureOfDisposal ? ` — ${r.natureOfDisposal}` : ''}.`,
        hearingHistory: [entry, ...(c.hearingHistory || [])],
      },
    };
  }

  if (!r.nextDate) return { kind: 'failed', summary: 'eCourts did not show a next date' };

  const stageChanged = !!r.stage && r.stage !== c.stage;
  if (r.nextDate === oldNext) {
    if (stageChanged || (r.judge && !c.judgeName)) {
      return {
        kind: 'updated',
        summary: stageChanged ? `Same date ${r.nextDate}; stage now "${r.stage}"` : `Same date ${r.nextDate}; judge added`,
        updated: { ...c, stage: r.stage || c.stage, judgeName: c.judgeName || r.judge },
      };
    }
    return { kind: 'unchanged', summary: `No change — still ${r.nextDate}` };
  }

  const entry: HearingEntry = {
    id: 'h-' + Date.now(), previousDate: c.previousDate, nextDate: c.nextDate,
    stage: c.stage, remarks: c.remarks, internalNotes: c.internalNotes,
  };
  return {
    kind: 'updated',
    summary: `${oldNext || 'no date'} → ${r.nextDate}${stageChanged ? ` · ${r.stage}` : ''}`,
    updated: {
      ...c,
      previousDate: c.nextDate || c.previousDate,
      nextDate: r.nextDate,
      stage: r.stage || c.stage,
      judgeName: r.judge || c.judgeName,
      remarks: `${note}.`,
      hearingHistory: [entry, ...(c.hearingHistory || [])],
    },
  };
}

/** Opens the official eCourts page for this CNR and waits for the advocate to enter the CAPTCHA. */
export async function lookupOnEcourts(c: Case, position?: { index: number; total: number }): Promise<EcourtsRaw> {
  const cnr = cleanCnr(c.cnrNumber);
  if (!isValidCnr(cnr)) return { status: 'invalid', message: 'CNR must be 16 letters/digits, e.g. MHAU010012342024' };
  if (!desktop?.ecourtsLookup) {
    // Browser version: open the official page and copy the CNR so it can be pasted.
    try { await navigator.clipboard.writeText(cnr); } catch { /* ignore */ }
    window.open(ecourtsPortalUrl(cnr), '_blank', 'noopener');
    return { status: 'unsupported', message: 'Opened eCourts in your browser (CNR copied). Automatic updates work in the Windows app.' };
  }
  return desktop.ecourtsLookup({ cnr, title: c.title, index: position?.index ?? 1, total: position?.total ?? 1 });
}

export function closeEcourtsWindow() {
  desktop?.ecourtsClose?.();
}
