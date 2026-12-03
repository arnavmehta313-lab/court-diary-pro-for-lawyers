import React from 'react';
import { 
  Gavel, 
  LayoutDashboard, 
  Briefcase, 
  PlusCircle, 
  BookOpen, 
  Calendar, 
  CalendarDays,
  Bell, 
  FileText, 
  Settings, 
  X,
  Scale,
  LogOut,
  Smartphone,
  Sparkles,
  DatabaseBackup,
  Search,
  Palette
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { THEMES, getTheme, nextTheme, setTheme } from '../lib/theme';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  currentUser?: any;
  userDisplayName: string;
  onLogOut?: () => void;
  onInstallApp?: () => void;
  onOpenSearch?: () => void;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  isOpen, 
  setIsOpen, 
  currentUser, 
  userDisplayName, 
  onLogOut,
  onInstallApp,
  onOpenSearch
}: SidebarProps) {
  const menuGroups: { label: string; items: { id: string; label: string; icon: any }[] }[] = [
    { label: 'Workspace', items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'cases', label: 'Cases', icon: Briefcase },
      { id: 'add-case', label: 'Add New Case', icon: PlusCircle },
    ]},
    { label: 'Court', items: [
      { id: 'daily-diary', label: 'Daily Diary', icon: BookOpen },
      { id: 'cause-list', label: 'Cause List', icon: Gavel },
      { id: 'calendar', label: 'Calendar Planner', icon: Calendar },
      { id: 'upcoming', label: 'Upcoming Hearings', icon: CalendarDays },
    ]},
    { label: 'Office', items: [
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'reports', label: 'Reports', icon: FileText },
      { id: 'backup', label: 'Backup & Export', icon: DatabaseBackup },
      { id: 'settings', label: 'Settings & AI', icon: Settings },
    ]},
  ];

  const [themeName, setThemeName] = useState(() => THEMES.find((x) => x.id === getTheme())!.name);
  useEffect(() => {
    const on = (e: Event) => setThemeName(THEMES.find((x) => x.id === (e as CustomEvent).detail)!.name);
    window.addEventListener('cdp-theme-changed', on);
    return () => window.removeEventListener('cdp-theme-changed', on);
  }, []);

  const userEmail = currentUser?.email || 'advocate@example.com';
  const userInitials = userDisplayName
    .split(' ')
    .filter(Boolean)
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'AD';

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-ink-950/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="sidebar-app-container"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/[0.06] text-slate-200 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Branding */}
        <div className="flex h-[72px] items-center justify-between px-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[#C9A04A] p-2 text-[#1A1508]">
              <Scale size={19} className="stroke-[2.25]" id="logo-icon" />
            </div>
            <div>
              <h1 className="font-display font-bold text-[17px] tracking-[-0.03em] leading-none text-white" id="sidebar-app-title">
                Court Diary <span className="font-accent text-[19px] text-[#C9A04A]">Pro</span>
              </h1>
              <span className="micro-label block mt-1.5 !text-[9px]">Advocate Suite</span>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden cursor-pointer"
            id="close-sidebar-btn"
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick search (Ctrl+K) */}
        {onOpenSearch && (
          <div className="px-4 pb-2 shrink-0">
            <button
              onClick={() => { onOpenSearch(); setIsOpen(false); }}
              id="sidebar-quick-search-btn"
              className="w-full flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-400 hover:text-white hover:border-white/15 hover:bg-white/[0.05] cursor-pointer transition-colors"
            >
              <Search size={15} className="shrink-0" />
              <span className="flex-1 text-left">Search cases…</span>
              <kbd className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-slate-400">Ctrl K</kbd>
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto space-y-5" id="sidebar-navigation-panel">
          {menuGroups.map((group) => (
            <div key={group.label}>
              <p className="micro-label px-3 pb-2 !text-[9px] !text-[#6B665D]">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`nav-${item.id}`}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsOpen(false);
                      }}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white/[0.06] text-[#FBF9F5]'
                          : 'text-[#A39D91] hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r bg-[#C9A04A]" />
                      )}
                      <Icon size={16} className={`shrink-0 transition-colors ${isActive ? 'text-[#D9B45A]' : 'text-[#7A756B] group-hover:text-slate-200'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* PWA Install Button Card in Sidebar */}
        {onInstallApp && (
          <div className="px-4 py-2 shrink-0">
            <button
              onClick={onInstallApp}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] text-slate-200 text-xs font-semibold py-2.5 transition-colors border border-white/[0.07] cursor-pointer"
              id="sidebar-pwa-install-btn"
            >
              <Smartphone size={14} className="text-[#C9A04A]" />
              <span>Install Desktop / Mobile App</span>
            </button>
          </div>
        )}

        {/* Footer/Advocate Profile Brief */}
        <div className="m-3 mt-1 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2E2C28] text-[#E7E3DB] font-semibold text-xs ring-1 ring-white/10">
                {userInitials || 'AD'}
              </div>
              <div className="overflow-hidden">
                <p className="font-sans text-[13px] font-semibold text-white truncate">
                  {userDisplayName}
                </p>
                <p className="text-[10.5px] text-[#827D72] truncate">
                  {userEmail}
                </p>
              </div>
            </div>

            {onLogOut && (
              <button
                onClick={onLogOut}
                title="Sign Out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                id="sign-out-btn"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[10px] text-[#6B665D]">
            <button
              onClick={() => { const t = nextTheme(getTheme()); setTheme(t); setThemeName(THEMES.find((x) => x.id === t)!.name); }}
              className="inline-flex items-center gap-1 hover:text-[#D9B45A] cursor-pointer font-semibold transition-colors"
              title="Switch colour theme"
              id="sidebar-theme-btn"
            >
              <Palette size={11} /> {themeName}
            </button>
            <button
              onClick={() => {
                setActiveTab('privacy');
                setIsOpen(false);
              }}
              className="hover:text-[#C9A04A] cursor-pointer font-semibold transition-colors"
            >
              Privacy →
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
