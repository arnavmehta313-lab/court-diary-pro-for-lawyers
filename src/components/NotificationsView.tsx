import { useState, useEffect } from 'react';
import { 
  Bell, 
  Settings, 
  Mail, 
  CheckCircle, 
  AlertTriangle, 
  Calendar, 
  Search, 
  Clock,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { Case, CommLog, NotificationSettings } from '../types';

interface NotificationsViewProps {
  logs: CommLog[];
  settings: NotificationSettings;
  onUpdateSettings: (s: NotificationSettings) => void;
  onClearLogs: () => void;
  currentUserEmail?: string;
  onLogOut?: () => void;
  onManualReminderScan?: () => Promise<any>;
  cases?: Case[];
}

export default function NotificationsView({ 
  logs, 
  settings, 
  onUpdateSettings,
  onClearLogs,
  currentUserEmail,
  onLogOut,
  onManualReminderScan,
  cases = []
}: NotificationsViewProps) {
  const [activeTab, setActiveTab] = useState<'logs' | 'scheduler'>('logs');
  const [localSettings, setLocalSettings] = useState<NotificationSettings>({ ...settings });

  const serializedSettings = JSON.stringify(settings);
  useEffect(() => {
    setLocalSettings({ ...settings });
  }, [serializedSettings]);

  const [searchTerm, setSearchTerm] = useState('');
  const [showClearLogsConfirm, setShowClearLogsConfirm] = useState(false);

  // Filtered log entries - ONLY Email is supported now, but keep listing any existing logs
  const filteredLogs = logs.filter(log => {
    const matchQuery = searchTerm === '' ||
      log.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.recipientContact.includes(searchTerm) ||
      log.message.toLowerCase().includes(searchTerm.toLowerCase());
    return matchQuery;
  });

  const handleToggleReminder = (key: 'sevenDays' | 'oneDay') => {
    const updated = {
      ...localSettings,
      reminderDays: {
        ...localSettings.reminderDays,
        [key]: !localSettings.reminderDays[key]
      }
    };
    setLocalSettings(updated);
  };

  const handleSaveSettings = () => {
    // Keep sms/whatsapp as false to avoid any background processing of those channels
    const toSave = {
      ...localSettings,
      enabledChannels: {
        sms: false,
        whatsapp: false,
        email: true
      },
      reminderDays: {
        ...localSettings.reminderDays,
        threeDays: false,
        onDate: false
      }
    };
    onUpdateSettings(toSave);
    if (typeof window !== 'undefined' && (window as any).showAppToast) {
      (window as any).showAppToast('Settings saved successfully', 'success');
    }
  };

  return (
    <div className="space-y-6" id="notifications-view-root">
      
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight">
            Client Notification Hub
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Dispatch hearing reminders, audit active communication logs, and configure scheduled thresholds
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 bg-white rounded-t-xl overflow-hidden shadow-sm">
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-6 py-3.5 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'logs'
              ? 'border-[#800000] text-[#800000] bg-[#800000]/5'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/40'
          }`}
        >
          <Clock size={14} />
          <span>Reminders History Dispatch Log ({logs.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('scheduler')}
          className={`flex items-center gap-2 px-6 py-3.5 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'scheduler'
              ? 'border-[#800000] text-[#800000] bg-[#800000]/5'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/40'
          }`}
        >
          <Settings size={14} />
          <span>Automated Reminder Rules</span>
        </button>
      </div>

      {/* Content wrapper */}
      <div className="bg-white rounded-b-xl border border-t-0 p-6 shadow-sm min-h-[380px]">
        {/* ======================= TAB 1: Dispatch Logs ======================= */}
        {activeTab === 'logs' && (
          <div className="space-y-5" id="notif-dispatch-log">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3.5 border-slate-100">
              <div className="flex flex-wrap gap-1.5">
                <span className="px-3 py-1 font-bold text-[11px] bg-[#800000] text-white rounded">
                  Email Channel Only
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400 pointer-events-none">
                    <Search size={13} />
                  </span>
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-1 bg-slate-50 border rounded text-xs focus:bg-white"
                  />
                </div>
                {logs.length > 0 && (
                  <button
                    onClick={() => {
                      setShowClearLogsConfirm(true);
                    }}
                    className="p-1 px-2 border rounded hover:bg-slate-50 text-slate-500 hover:text-rose-600 font-semibold text-xs flex items-center gap-1 shrink-0"
                  >
                    <Trash2 size={12} />
                    <span>Clear Logs</span>
                  </button>
                )}
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Mail size={36} className="text-slate-200 mx-auto mb-2" />
                <p className="font-semibold text-slate-700 text-sm">No reminder logs found</p>
                <p className="text-xs text-slate-400 mt-1">Dispatched notifications or reminders from the Case panel will register here.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[480px] overflow-y-auto pr-2">
                {/* Desktop Table View */}
                <div className="overflow-x-auto border border-slate-150 rounded-xl bg-white shadow-sm">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="p-3">Date</th>
                        <th className="p-3">Case</th>
                        <th className="p-3">Client</th>
                        <th className="p-3">Channel</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLogs.map(log => {
                        const caseItem = cases.find(c => c.id === log.caseId);
                        const caseDisplay = caseItem ? `${caseItem.title} (${caseItem.caseNumber})` : 'N/A';
                        return (
                          <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-3 text-slate-500 whitespace-nowrap font-mono">{log.timestamp}</td>
                            <td className="p-3 text-slate-800 font-medium truncate max-w-[200px]" title={caseDisplay}>{caseDisplay}</td>
                            <td className="p-3 text-slate-700">
                              <span className="font-semibold block text-slate-850">{log.recipientName}</span>
                              <span className="text-[10px] text-slate-400 font-mono">{log.recipientContact}</span>
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-800 border border-blue-200/50">
                                {log.channel}
                              </span>
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                log.status === 'Sent' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                                'bg-rose-50 text-rose-800 border border-rose-200'
                              }`}>
                                {log.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================= TAB 2: Scheduler Rules ======================= */}
        {activeTab === 'scheduler' && (
          <div className="grid gap-8 md:grid-cols-12 items-start" id="notif-scheduler-rules">
            
            {/* Rule Config Panel: Left */}
            <div className="md:col-span-7 space-y-6">
              {/* Hearing Reminders (SMTP/Email Service) Section */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2 border-b pb-2.5">
                  <Mail size={18} className="text-[#800000]" />
                  <div>
                    <h4 className="font-sans font-bold text-slate-800 text-sm">Hearing Reminders</h4>
                    <p className="text-[11px] text-slate-400">Configure transactional legal notification alerts for clients</p>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block text-xs font-bold text-slate-900">
                      Automatically email clients before their hearing
                    </span>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      If enabled, our background scheduler scan automatically delivers docket information alerts directly to client emails prior to their case hearing date based on the configured thresholds.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = {
                        ...localSettings,
                        emailRemindersEnabled: !localSettings.emailRemindersEnabled
                      };
                      setLocalSettings(updated);
                    }}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all flex items-center shrink-0 cursor-pointer ${
                      localSettings.emailRemindersEnabled ? 'bg-[#800000] justify-end' : 'bg-slate-200 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </button>
                </div>

                {/* Account display and change option */}
                <div className="bg-white border border-slate-100 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                  <div>
                    <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-sans">
                      Sending Account
                    </span>
                    <span className="font-mono text-slate-800 font-semibold break-all">
                      {currentUserEmail || 'advocate@example.com'}
                    </span>
                  </div>
                  {onLogOut && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Changing the account requires logging out of the current session first. Would you like to sign out now to log in with a different email/Google account?')) {
                          onLogOut();
                        }
                      }}
                      className="text-[#800000] hover:text-[#600000] font-bold border border-red-200 bg-red-50/20 hover:bg-red-50 px-2.5 py-1 rounded transition-colors cursor-pointer shrink-0"
                    >
                      Change Account
                    </button>
                  )}
                </div>

                {/* Manual Scan Trigger */}
                {onManualReminderScan && localSettings.emailRemindersEnabled && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onManualReminderScan}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm"
                    >
                      <RefreshCw size={14} />
                      <span>Manually Run Hearing Reminders Scan Now</span>
                    </button>
                    <p className="text-[10px] text-slate-400 mt-1.5 text-center leading-normal">
                      Scans active litigation cases for dates matching exactly 7 days and 1 day away, then dispatches and logs reminder alerts.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-b pb-2.5">
                <h4 className="font-sans font-bold text-slate-800 text-sm">Automated Reminder Thresholds</h4>
                <p className="text-[11px] text-slate-400">Trigger communication alerts before upcoming trial listings</p>
              </div>

              {/* Threshold options */}
              <div className="space-y-4">
                {[
                  { key: 'sevenDays', label: '7 Days Before Hearing', desc: 'Send reminders for client brief preparation' },
                  { key: 'oneDay', label: '1 Day Before Hearing (Urgent)', desc: 'Final warning on case number listings and courtroom numbers' }
                ].map(opt => {
                  const isActive = localSettings.reminderDays[opt.key as 'sevenDays' | 'oneDay'];
                  return (
                    <div 
                      key={opt.key}
                      onClick={() => handleToggleReminder(opt.key as 'sevenDays' | 'oneDay')}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 cursor-pointer transition-all ${
                        isActive
                          ? 'bg-red-50/20 border-[#800000] shadow-sm'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className={`font-sans font-bold text-xs ${isActive ? 'text-[#800000]' : 'text-slate-800'}`}>{opt.label}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</p>
                      </div>

                      {/* Customized Toggle switch representation */}
                      <div className={`w-10 h-5.5 rounded-full p-0.5 transition-all flex items-center ${
                        isActive ? 'bg-[#800000] justify-end' : 'bg-slate-200 justify-start'
                      }`}>
                        <span className="w-4.5 h-4.5 rounded-full bg-white shadow-sm" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Active Channels */}
              <div className="pt-4 border-t border-slate-100">
                <h5 className="font-bold text-slate-800 text-xs mb-3">Allowed Output Channels</h5>
                
                <div className="grid gap-3 sm:grid-cols-1">
                  {[
                    { key: 'email', label: 'Gmail SMTP Email Service', icon: Mail }
                  ].map(ch => {
                    return (
                      <div
                        key={ch.key}
                        className="p-3.5 border rounded-xl flex items-center justify-between bg-slate-900 border-slate-900 text-white font-bold"
                      >
                        <div className="flex items-center gap-2">
                          <Mail size={16} className="text-[#800000]" />
                          <span className="text-xs font-semibold leading-none">{ch.label}</span>
                        </div>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                id="save-scheduler-rules-btn"
                onClick={handleSaveSettings}
                className="w-full sm:w-auto bg-[#800000] hover:bg-[#600000] text-white text-xs font-bold py-2 px-5 rounded-lg shadow"
              >
                Persist Reminder Configurations
              </button>
            </div>

            {/* Template Information Tips: Right */}
            <div className="md:col-span-5 bg-red-50/10 border border-red-200 p-5 rounded-xl space-y-4">
              <h4 className="font-sans font-bold text-[#800000] text-xs uppercase tracking-wide flex items-center gap-1.5 border-b border-red-200/50 pb-2">
                <Bell size={13} className="text-[#800000]" />
                <span>Regulatory Template Rules</span>
              </h4>

              <div className="space-y-3.5 text-xs text-red-900 leading-relaxed">
                <div>
                  <p className="font-bold text-slate-850">Standard Email Layout:</p>
                  <p className="text-[11px] text-slate-500 mt-1 bg-white/70 p-2 rounded border border-red-100 font-sans">
                    "Dear [Client Name], your case [Case Number] is listed before [Court Name] on [Next Date]. Please contact your advocate if required."
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-850">System Compliance:</p>
                  <p className="text-[11px] text-slate-500">
                    Automatic date updates will auto-scan all active trial schedules daily and queue reminders in the background logs.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Custom Confirmation Modal: Clear Communication Logs */}
      {showClearLogsConfirm && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="clear-logs-confirm-modal">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="bg-rose-50 p-2 rounded-full">
                  <AlertTriangle size={20} className="text-rose-500" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Clear Reminder Logs</h3>
              </div>
              
              <div className="space-y-1.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete all archived communication logs?
                </p>
                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-100">
                  This will clear your dispatched message logs view.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClearLogsConfirm(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearLogs();
                    setShowClearLogsConfirm(false);
                  }}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer transition-all shadow-sm"
                >
                  Delete Logs Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
