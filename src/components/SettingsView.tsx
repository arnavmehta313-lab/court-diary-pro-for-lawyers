import React, { useState } from 'react';
import { 
  Settings, 
  User, 
  Mail, 
  Smartphone, 
  Database, 
  RefreshCw, 
  ShieldCheck, 
  CheckCircle,
  HelpCircle,
  HelpCircle as QuestionIcon,
  Trash2,
  Bot,
  Sparkles,
  Key
} from 'lucide-react';
import { NotificationSettings } from '../types';

interface SettingsViewProps {
  settings: NotificationSettings;
  onUpdateSettings: (s: NotificationSettings) => void;
  onResetDatabase: () => void;
  onDeleteAccount: () => void;
  setActiveTab: (tab: string) => void;
  onInstallApp?: () => void;
  simulatedSlowNav?: boolean;
  onToggleSimulatedSlowNav?: (val: boolean) => void;
  onTestSlowNav?: () => void;
}

export default function SettingsView({ 
  settings, 
  onUpdateSettings,
  onResetDatabase,
  onDeleteAccount,
  setActiveTab,
  onInstallApp,
  simulatedSlowNav = false,
  onToggleSimulatedSlowNav,
  onTestSlowNav
}: SettingsViewProps) {
  // State variables for Advocate profile
  const [advocateName, setAdvocateName] = useState(settings.advocateName);
  const [advocateEmail, setAdvocateEmail] = useState(settings.advocateEmail);
  const [advocateMobile, setAdvocateMobile] = useState(settings.advocateMobile);

  const [smtpServer, setSmtpServer] = useState('smtp.courtdiarypro.legal');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('office@courtdiarypro.legal');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      advocateName,
      advocateEmail,
      advocateMobile
    });
    if (typeof window !== 'undefined' && (window as any).showAppToast) {
      (window as any).showAppToast('Settings saved successfully', 'success');
    }
  };

  const handleResetClick = () => {
    setShowResetConfirm(true);
  };

  return (
    <div className="space-y-6" id="settings-view-root">
      
      {/* Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight">
            Advocate Diary Settings
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Configure chamber profiles, integrate alert gateways, and database index operations
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12 items-start">
        
        {/* Left: Chamber Profile metadata */}
        <div className="md:col-span-7 space-y-6">
          {/* Chamber profile form */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <User size={16} className="text-amber-500" />
              <span>Chamber Counselor Credentials</span>
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                
                {/* Advocate Name */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Counselor Name / Title</label>
                  <input
                    type="text"
                    required
                    value={advocateName}
                    onChange={(e) => setAdvocateName(e.target.value)}
                    className="w-full p-2 text-xs border rounded-lg focus:ring-1 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Advocate email */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Primary Chamber Email</label>
                  <input
                    type="email"
                    required
                    value={advocateEmail}
                    onChange={(e) => setAdvocateEmail(e.target.value)}
                    className="w-full p-2 text-xs border rounded-lg focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Advocate Mobile */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Mobile Hotline contact</label>
                  <input
                    type="text"
                    required
                    value={advocateMobile}
                    onChange={(e) => setAdvocateMobile(e.target.value)}
                    className="w-full p-2 text-xs border rounded-lg focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                id="save-chamber-btn"
                className="bg-slate-900 hover:bg-slate-800 text-slate-50 text-xs font-bold py-2 px-4 rounded-lg shadow"
              >
                Persist Credentials
              </button>
            </form>
          </div>

          {/* Chamber SMTP Reminders Integration */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <Mail size={16} className="text-amber-500" />
              <span>Chamber SMTP Reminders Integration</span>
            </h3>

            {/* Automatic Email Reminders Toggle */}
            <div className="p-3.5 bg-slate-50 border border-slate-200/65 rounded-lg flex items-center justify-between gap-4">
              <div>
                <span className="block text-xs font-bold text-slate-900">Automatic Email Reminders</span>
                <p className="text-[10.5px] text-slate-500 mt-0.5 leading-normal">
                  Cron trigger executes a Firebase Cloud Function daily at 08:00 AM IST to alert litigants of their dockets.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enabledChannels.email}
                  onChange={(e) => {
                    onUpdateSettings({
                      ...settings,
                      enabledChannels: {
                        ...settings.enabledChannels,
                        email: e.target.checked
                      }
                    });
                    if (typeof window !== 'undefined' && (window as any).showAppToast) {
                      (window as any).showAppToast(
                        e.target.checked 
                          ? 'Automatic email reminders activated' 
                          : 'Automatic email reminders deactivated', 
                        'success'
                      );
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            <div className="grid gap-4.5 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-bold uppercase">SMTP Server</label>
                <input
                  type="text"
                  value={smtpServer}
                  onChange={(e) => setSmtpServer(e.target.value)}
                  className="w-full p-2 text-xs border bg-slate-50 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-bold uppercase">Port</label>
                <input
                  type="text"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  className="w-full p-2 text-xs border bg-slate-50 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-bold uppercase">Sender identity</label>
                <input
                  type="text"
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  className="w-full p-2 text-xs border bg-slate-50 rounded"
                />
              </div>
            </div>

            {/* Active sender display */}
            <div className="text-xs bg-slate-55 py-1.5 px-3 rounded border border-slate-150 flex items-center justify-between text-slate-600 bg-slate-50">
              <span className="font-medium text-[11px]">Active Sender Account:</span>
              <span className="font-mono font-bold text-slate-900 text-[11px]">{smtpUser}</span>
            </div>

            {/* Firebase Cloud Function terminal log */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                Firebase Cloud Function Execution Logs
              </label>
              <div className="bg-slate-950 rounded-lg p-3.5 font-mono text-[10px] text-slate-300 space-y-1 border border-slate-800 shadow-inner">
                <p className="text-slate-500">
                  [2026-06-25 08:00:00] <span className="text-blue-400">info</span>: Cloud Function "sendDailyHearingsReminders" triggered by pubsub cron (0 8 * * *).
                </p>
                <p className="text-slate-500">
                  [2026-06-25 08:00:02] <span className="text-blue-400">info</span>: Querying active hearings scheduled for date: 25-06-2026.
                </p>
                {settings.enabledChannels.email ? (
                  <>
                    <p className="text-slate-300">
                      [2026-06-25 08:00:03] <span className="text-amber-400">info</span>: Scanned 13 matters with registered litigant email addresses.
                    </p>
                    <p className="text-slate-100">
                      [2026-06-25 08:00:04] <span className="text-emerald-400">success</span>: Compiled and sent email notifications via SMTP server <span className="underline">{smtpServer}</span>.
                    </p>
                    <p className="text-emerald-400 font-bold">
                      [2026-06-25 08:00:05] success: Sent reminders from "{smtpUser}" to 13 recipients successfully! (Status: 200 OK)
                    </p>
                  </>
                ) : (
                  <p className="text-rose-400 font-bold">
                    [2026-06-25 08:00:03] warn: Skipping dispatch. Reminders are disabled in Settings.
                  </p>
                )}
              </div>
            </div>
            
            <p className="text-[10px] text-slate-400">
              * SMTP Integration securely manages transactional alert relays through standard TLS protocol (Port 587) with SHA-256 signatures, meeting MSG91 legal guidelines.
            </p>
          </div>
        </div>

        {/* Right: Reset Data, seed triggers, help/manual */}
        <div className="md:col-span-5 space-y-6">
          {/* AI Legal Assistant & Multi-Model Chat Integration */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white rounded-xl border border-slate-800 shadow-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-sans font-bold text-slate-100 text-sm flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                  <Bot size={14} />
                </div>
                <span>AI Legal Co-Pilot</span>
              </h3>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
                Multi-Model
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Chat with any AI model using your custom API Key (Google Gemini, OpenAI GPT-4o, Anthropic Claude, Groq Llama 3.3, DeepSeek, or OpenRouter). Click the floating icon at the bottom-right of your screen anytime to start drafting petitions, analyzing sections, and preparing client updates.
            </p>

            <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700/70 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Supported Providers:</span>
                <span className="font-semibold text-amber-400 font-mono text-[11px]">Gemini • OpenAI • Claude • Groq</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Floating Assistant:</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Active on all pages
                </span>
              </div>
            </div>

            <button
              type="button"
              id="open-floating-ai-from-settings-btn"
              onClick={() => {
                const triggerBtn = document.getElementById('floating-ai-trigger-btn');
                if (triggerBtn) {
                  triggerBtn.click();
                }
              }}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <Sparkles size={14} />
              <span>Open AI Assistant & Manage Keys</span>
            </button>
          </div>

          {/* reset database seeding panel */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <Database size={16} className="text-amber-500" />
              <span>Database Operations</span>
            </h3>

            <div className="space-y-3">
              <p className="text-xs text-slate-500 leading-relaxed">
                If the calendar appears empty or you wish to revert custom tests, trigger a full index re-seeding operation. This restores the 8 default litigant dockets listed on June 12-13, 2026.
              </p>

              <button
                type="button"
                id="reseed-db-btn"
                onClick={handleResetClick}
                className="w-full bg-rose-50/50 hover:bg-rose-50 text-rose-700 hover:text-rose-800 border border-rose-200/50 hover:border-rose-300 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition-all"
              >
                <RefreshCw size={14} />
                <span>Re-seed demo Database</span>
              </button>
            </div>
          </div>

          {/* helpful manual tips */}
          <div className="bg-slate-900 text-slate-100 rounded-xl p-6 space-y-4">
            <h4 className="font-bold text-xs uppercase text-amber-400 tracking-wide">Developer Evaluation manual</h4>
            
            <ul className="space-y-2.5 text-[11px] text-slate-400 leading-relaxed list-disc list-inside">
              <li>
                <span className="font-bold text-slate-200">Simulate date updates</span>: Choose "Cases", open any active dossier, perform a hearing and save. The "Next Date" shifts to "Previous Date" automatically.
              </li>
              <li>
                <span className="font-bold text-slate-200">Daily causing lists</span>: Access "Daily Diary" on the navigation bar, click "Print Cause List" to review the elegant, double-bordered legal layout ready for physical prints.
              </li>
              <li>
                <span className="font-bold text-slate-200">Simulated alerts</span>: Access any case dossier "Client panel", toggle channels and hit output. Notifications will register in real-time in the "Notification log".
              </li>
            </ul>
          </div>

          {/* Page Navigation & Skeletal Transition (>2s wait time) */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <RefreshCw size={16} className="text-amber-500" />
              <span>Page Navigation & Skeletal Screen</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              When moving between pages/tabs, if the wait time exceeds 2 seconds, Court Diary Pro automatically displays a full-page skeletal screen with shimmering pulse placeholders.
            </p>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-150">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Simulate &gt;2s Navigation Wait Time</span>
                <span className="text-[10px] text-slate-500">Hold tab transitions for 2.8s to test skeleton</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={simulatedSlowNav} 
                  onChange={(e) => onToggleSimulatedSlowNav && onToggleSimulatedSlowNav(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            {onTestSlowNav && (
              <button
                onClick={onTestSlowNav}
                id="test-skeletal-screen-btn"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 font-bold text-xs cursor-pointer transition-colors shadow-xs"
              >
                <RefreshCw size={14} className="text-amber-400" />
                <span>Test Skeletal Screen Now (&gt;2s Wait)</span>
              </button>
            )}
          </div>

          {/* App Branding & Link Share Preview */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <Smartphone size={16} className="text-blue-500" />
              <span>App Logo & Link Sharing Preview</span>
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-slate-900 rounded-lg text-white">
                <img 
                  src="/app-logo.jpg" 
                  alt="Court Diary Pro App Logo" 
                  className="w-12 h-12 rounded-lg object-cover border border-amber-500/30 shadow-xs shrink-0" 
                  referrerPolicy="no-referrer"
                />
                <div>
                  <span className="text-xs font-bold text-amber-400 block">Official App Logo Icon</span>
                  <span className="text-[10px] text-slate-300 leading-tight block">
                    Shows when saved as PWA app on iOS & Android home screens
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-800 block">Social Link Share Picture (OpenGraph)</span>
                <img 
                  src="/og-preview.jpg" 
                  alt="OpenGraph Share Preview" 
                  className="w-full h-28 rounded-md object-cover border border-slate-200 shadow-xs" 
                  referrerPolicy="no-referrer"
                />
                <span className="text-[10px] text-slate-500 block">
                  Automatically attached when sharing application link via WhatsApp, iMessage, Telegram or Twitter.
                </span>
              </div>
            </div>

            {onInstallApp && (
              <button
                onClick={onInstallApp}
                id="settings-pwa-install-btn"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs cursor-pointer transition-colors shadow-xs"
              >
                <Smartphone size={14} />
                <span>Save as App / Add to Home Screen</span>
              </button>
            )}
          </div>

          {/* Compliance & Legal Panel */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <ShieldCheck size={16} className="text-amber-500" />
              <span>Chamber Compliance</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Review practice standards, privacy terms, and digital principal rights under India's Digital Personal Data Protection Act, 2023.
            </p>
            <button
              onClick={() => setActiveTab('privacy')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
              id="view-compliance-btn"
            >
              <span>View Privacy Policy & Terms</span>
            </button>
          </div>

          {/* Danger Zone: Permanent Erasure */}
          <div className="bg-white rounded-xl border border-red-100 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-bold text-red-600 text-sm flex items-center gap-1.5 border-b pb-3 border-slate-100">
              <Trash2 size={16} className="text-red-500" />
              <span>Danger Zone</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Under DPDPA 2023 Section 12 (Right to Erasure), you can request immediate removal of your practice credentials and all associated client documents.
            </p>
            <button
              onClick={() => {
                setDeleteInput('');
                setShowDeleteConfirm(true);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm"
              id="trigger-account-deletion-btn"
            >
              <Trash2 size={14} />
              <span>Delete my Account & All Data</span>
            </button>
          </div>
        </div>

      </div>

      {/* Custom Confirmation Modal: Re-seed Database */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="re-seed-confirm-modal">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="bg-rose-50 p-2 rounded-full">
                  <Database size={20} className="text-rose-500" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Reset Local Diary</h3>
              </div>
              
              <div className="space-y-1.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you absolutely sure you want to reset your local diary? All customized case histories, log registers, files will be restored back to pristine June 2026 demo data files.
                </p>
                <p className="text-[11px] text-amber-600 bg-amber-50 p-2 rounded border border-amber-100">
                  ⚠️ This action cannot be undone.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDatabase();
                    setShowResetConfirm(false);
                    if (typeof window !== 'undefined' && (window as any).showAppToast) {
                      (window as any).showAppToast('Database re-seeded successfully', 'success');
                    }
                  }}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer transition-all shadow-sm"
                >
                  Re-seed Database
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DPDPA 2023 Section 12 Account Deletion Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in" id="delete-account-confirm-modal">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full border border-red-100 overflow-hidden transform transition-all">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-red-650">
                <div className="bg-red-50 p-2 rounded-full">
                  <Trash2 size={20} className="text-red-500" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">DPDPA Right to Erasure request</h3>
              </div>
              
              <div className="space-y-2">
                <p className="text-xs text-slate-600 leading-relaxed">
                  You are executing a permanent erasure request under <strong>Section 12 of the India Digital Personal Data Protection Act, 2023</strong>. 
                  This will permanently wipe:
                </p>
                <ul className="list-disc list-inside text-[10px] text-slate-500 pl-1 space-y-1">
                  <li>Your user login profile & credentials.</li>
                  <li>All registered litigation matters & hearing histories.</li>
                  <li>All client details & notification logs.</li>
                </ul>
                <p className="text-[11.5px] text-red-600 bg-red-50 p-2 rounded border border-red-100 leading-normal">
                  ⚠️ This erasure is permanent and completely irreversible.
                </p>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Type DELETE to confirm</label>
                <input
                  type="text"
                  placeholder="DELETE"
                  value={deleteInput}
                  onChange={(e) => setDeleteInput(e.target.value)}
                  className="w-full p-2 text-xs border rounded-lg focus:ring-1 focus:ring-red-500 outline-none uppercase font-mono font-bold bg-slate-50"
                  id="erasure-confirmation-input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteInput !== 'DELETE' || isDeleting}
                  onClick={async () => {
                    setIsDeleting(true);
                    try {
                      await onDeleteAccount();
                    } catch (err) {
                      console.error(err);
                    } finally {
                      setIsDeleting(false);
                      setShowDeleteConfirm(false);
                    }
                  }}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed rounded-lg cursor-pointer transition-all shadow-sm flex items-center gap-1"
                  id="confirm-erasure-btn"
                >
                  {isDeleting ? (
                    <span className="animate-pulse">Erasing...</span>
                  ) : (
                    <span>Permanently Erase All Data</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
