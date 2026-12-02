import { useEffect, useRef, useState } from 'react';
import {
  DatabaseBackup, Download, Upload, FileSpreadsheet, BellRing, Power, Cloud, AlertTriangle, CheckCircle,
} from 'lucide-react';
import { Case, CommLog, NotificationSettings, getTodayDDMMYYYY } from '../types';
import { desktop, isDesktopApp, saveTextFile } from '../lib/desktop';
import {
  DesktopReminderPrefs, loadReminderPrefs, saveReminderPrefs, showDesktopNotification, summarise,
} from '../lib/useDesktopReminders';
import { clearSavedFirebaseConfig, getFirebaseConfig, isConfigFromEnv } from '../lib/firebaseConfig';

interface BackupViewProps {
  cases: Case[];
  logs: CommLog[];
  settings: NotificationSettings;
  onRestoreCases: (cases: Case[]) => Promise<number>;
}

const BACKUP_FORMAT = 'court-diary-pro-backup';

function csvCell(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function casesToCsv(cases: Case[]): string {
  const header = [
    'Sr. No.', 'Case Title (Parties)', 'Case No.', 'Year', 'CNR No.', 'Court', 'Court Type', 'Category',
    'Status', 'Previous Date', 'Next Date', 'Stage', 'Judge', 'Client Name(s)', 'Client Mobile(s)',
    'Client Email(s)', 'Remarks',
  ];
  const rows = cases.map((c, i) => [
    i + 1, c.title, c.caseNumber, c.year, c.cnrNumber, c.courtName, c.courtType, c.category, c.status,
    c.previousDate, c.nextDate, c.stage, c.judgeName,
    (c.clients || []).map((x) => x.name).filter(Boolean).join('; '),
    (c.clients || []).map((x) => x.mobile).filter(Boolean).join('; '),
    (c.clients || []).map((x) => x.email).filter(Boolean).join('; '),
    c.remarks,
  ]);
  // BOM so Excel opens Marathi/Hindi names correctly.
  return '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
}

function stamp() {
  return getTodayDDMMYYYY();
}

export default function BackupView({ cases, logs, settings, onRestoreCases }: BackupViewProps) {
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pending, setPending] = useState<Case[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useState<DesktopReminderPrefs>(loadReminderPrefs);
  const [autoStart, setAutoStart] = useState<boolean | null>(null);
  const [notifPermission, setNotifPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const fbConfig = getFirebaseConfig();
  const fbFromEnv = isConfigFromEnv();
  const { todays, tomorrows, stale } = summarise(cases);

  useEffect(() => {
    desktop?.getAutoStart().then(setAutoStart).catch(() => setAutoStart(null));
  }, []);

  const exportBackup = async () => {
    const payload = {
      format: BACKUP_FORMAT,
      version: 1,
      exportedAt: new Date().toISOString(),
      counts: { cases: cases.length, logs: logs.length },
      settings,
      cases,
      logs,
    };
    const ok = await saveTextFile(`CourtDiary-Backup-${stamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
    if (ok) setMessage({ type: 'ok', text: `Backup saved with ${cases.length} case(s).` });
  };

  const exportCsv = async (list: Case[], name: string) => {
    if (list.length === 0) {
      setMessage({ type: 'err', text: 'Nothing to export in this list.' });
      return;
    }
    const ok = await saveTextFile(`${name}-${stamp()}.csv`, casesToCsv(list), 'text/csv');
    if (ok) setMessage({ type: 'ok', text: `Exported ${list.length} case(s) — opens directly in Excel.` });
  };

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list: Case[] = Array.isArray(data) ? data : data?.cases;
      if (!Array.isArray(list) || list.some((c) => !c || typeof c !== 'object' || !c.title)) {
        throw new Error('This file is not a Court Diary Pro backup.');
      }
      setPending(list);
      setMessage(null);
    } catch (err: any) {
      setPending(null);
      setMessage({ type: 'err', text: err?.message || 'Could not read the file.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmRestore = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const n = await onRestoreCases(pending);
      setMessage({ type: 'ok', text: `Restored ${n} case(s). Cases with the same ID were overwritten; all others were kept.` });
      setPending(null);
    } catch (err: any) {
      setMessage({ type: 'err', text: `Restore failed: ${err?.message || err}` });
    } finally {
      setBusy(false);
    }
  };

  const updatePrefs = (p: Partial<DesktopReminderPrefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    saveReminderPrefs(next);
  };

  const testNotification = async () => {
    const ok = await showDesktopNotification(
      'Court Diary Pro — test reminder',
      `Today: ${todays.length} hearing(s). Tomorrow: ${tomorrows.length}. Pending date updates: ${stale.length}.`
    );
    setNotifPermission(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
    if (!ok) setMessage({ type: 'err', text: 'Notifications are blocked. Allow them in Windows Settings → System → Notifications.' });
  };

  const toggleAutoStart = async () => {
    if (!desktop) return;
    const next = await desktop.setAutoStart(!autoStart);
    setAutoStart(next);
  };

  const card = 'bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4';
  const h3 = 'font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100';
  const btn = 'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg font-bold text-xs cursor-pointer transition-colors';

  return (
    <div className="space-y-6 max-w-5xl" id="backup-export-view">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <DatabaseBackup className="text-amber-500" /> Backup, Export & Desktop
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Keep an offline copy of your diary, send case lists to Excel, and control Windows reminders.
        </p>
      </div>

      {message && (
        <div className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${message.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          {message.type === 'ok' ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Backup / restore */}
        <div className={card}>
          <h3 className={h3}><Download size={16} className="text-amber-500" /> Full Backup</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Saves every case, hearing history, client detail and communication log into one <b>.json</b> file.
            Keep it on a pen drive or Google Drive as a safety copy.
          </p>
          <button onClick={exportBackup} id="export-backup-btn" className={`${btn} w-full bg-slate-900 text-white hover:bg-slate-800`}>
            <Download size={14} /> Download Backup ({cases.length} cases)
          </button>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <p className="text-xs font-semibold text-slate-700">Restore from a backup file</p>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => onPickFile(e.target.files?.[0])} />
            <button onClick={() => fileRef.current?.click()} id="restore-backup-btn" className={`${btn} w-full border border-slate-300 text-slate-800 hover:bg-slate-50`}>
              <Upload size={14} /> Choose Backup File…
            </button>
            {pending && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-2">
                <p className="text-xs text-amber-900">
                  Found <b>{pending.length}</b> case(s) in this file. Restoring adds them to your diary and
                  overwrites any case with the same ID. Nothing else is deleted.
                </p>
                <div className="flex gap-2">
                  <button disabled={busy} onClick={confirmRestore} className={`${btn} bg-amber-500 text-slate-950 hover:bg-amber-600 disabled:opacity-50`}>
                    {busy ? 'Restoring…' : 'Restore now'}
                  </button>
                  <button disabled={busy} onClick={() => setPending(null)} className={`${btn} text-slate-600 hover:bg-slate-100`}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Excel */}
        <div className={card}>
          <h3 className={h3}><FileSpreadsheet size={16} className="text-emerald-600" /> Export to Excel</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Exports as <b>.csv</b>, which opens straight in Excel with party names, case numbers, dates, stage and client contacts.
          </p>
          <div className="grid gap-2">
            <button onClick={() => exportCsv(cases, 'CourtDiary-AllCases')} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>
              All cases ({cases.length})
            </button>
            <button onClick={() => exportCsv(cases.filter((c) => (c.status || 'Active') === 'Active'), 'CourtDiary-ActiveCases')} className={`${btn} border border-emerald-300 text-emerald-800 hover:bg-emerald-50`}>
              Active cases only
            </button>
            <button onClick={() => exportCsv(tomorrows, 'CourtDiary-Tomorrow')} className={`${btn} border border-emerald-300 text-emerald-800 hover:bg-emerald-50`}>
              Tomorrow's board ({tomorrows.length})
            </button>
            <button onClick={() => exportCsv(stale, 'CourtDiary-DatesToUpdate')} className={`${btn} border border-rose-300 text-rose-800 hover:bg-rose-50`}>
              Cases needing date update ({stale.length})
            </button>
          </div>
        </div>

        {/* Reminders */}
        <div className={card}>
          <h3 className={h3}><BellRing size={16} className="text-blue-600" /> Windows Hearing Reminders</h3>
          <label className="flex items-center justify-between gap-3 text-sm text-slate-800 cursor-pointer">
            <span>Show reminder pop-ups on this computer</span>
            <input type="checkbox" checked={prefs.enabled} onChange={(e) => updatePrefs({ enabled: e.target.checked })} className="h-4 w-4 accent-amber-500" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-600 space-y-1">
              <span className="block font-semibold">Morning — today's board</span>
              <input type="time" value={prefs.morningTime} onChange={(e) => updatePrefs({ morningTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-xs text-slate-600 space-y-1">
              <span className="block font-semibold">Evening — tomorrow's board</span>
              <input type="time" value={prefs.eveningTime} onChange={(e) => updatePrefs({ eveningTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
          </div>
          <p className="text-[11px] text-slate-500">
            Reminders appear while Court Diary Pro is running (it keeps running in the system tray when you close the window).
            Permission: <b>{notifPermission}</b>
          </p>
          <button onClick={testNotification} className={`${btn} w-full border border-blue-300 text-blue-800 hover:bg-blue-50`}>
            Send a test reminder
          </button>
        </div>

        {/* Desktop + connection */}
        <div className={card}>
          <h3 className={h3}><Power size={16} className="text-slate-700" /> Desktop & Connection</h3>
          {isDesktopApp ? (
            <label className="flex items-center justify-between gap-3 text-sm text-slate-800 cursor-pointer">
              <span>Start Court Diary Pro when Windows starts</span>
              <input type="checkbox" checked={!!autoStart} disabled={autoStart === null} onChange={toggleAutoStart} className="h-4 w-4 accent-amber-500" />
            </label>
          ) : (
            <p className="text-xs text-slate-500">Install the Windows app to enable start-up launch and tray mode.</p>
          )}
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1">
            <p className="flex items-center gap-1.5 font-semibold"><Cloud size={14} /> Cloud database</p>
            <p>Project: <span className="font-mono">{fbConfig?.projectId || '—'}</span></p>
            <p>Offline cache: <b>on</b> — your cases open even without internet and sync when you reconnect.</p>
          </div>
          {!fbFromEnv && (
            <button
              onClick={() => {
                if (confirm('Disconnect this Firebase project? You will be asked to paste a new configuration. Your cloud data is not deleted.')) {
                  clearSavedFirebaseConfig();
                  window.location.reload();
                }
              }}
              className={`${btn} w-full text-rose-700 border border-rose-200 hover:bg-rose-50`}
            >
              Change Firebase project
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
