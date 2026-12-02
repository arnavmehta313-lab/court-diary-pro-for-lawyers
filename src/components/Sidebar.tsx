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
  Search
} from 'lucide-react';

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
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'cases', label: 'Cases', icon: Briefcase },
    { id: 'calendar', label: 'Calendar Planner', icon: Calendar },
    { id: 'add-case', label: 'Add New Case', icon: PlusCircle },
    { id: 'daily-diary', label: 'Daily Diary', icon: BookOpen },
    { id: 'cause-list', label: 'Cause List', icon: Gavel },
    { id: 'upcoming', label: 'Upcoming Hearings', icon: CalendarDays },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'backup', label: 'Backup & Export', icon: DatabaseBackup },
    { id: 'settings', label: 'Settings & AI', icon: Settings },
  ];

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
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="sidebar-app-container"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 border-r border-slate-800 text-slate-200 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Branding */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-gradient-to-tr from-amber-600 to-amber-500 p-2 text-slate-950 shadow-md">
              <Scale size={20} className="stroke-[2.5]" id="logo-icon" />
            </div>
            <div>
              <h1 className="font-sans font-bold text-base tracking-tight leading-tight text-white" id="sidebar-app-title">
                Court Diary <span className="text-amber-400">Pro</span>
              </h1>
              <span className="font-mono text-[10px] text-slate-400 tracking-wider uppercase block">
                Advocate Suite
              </span>
            </div>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
            id="close-sidebar-btn"
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick search (Ctrl+K) */}
        {onOpenSearch && (
          <div className="px-3.5 pt-4 shrink-0">
            <button
              onClick={() => { onOpenSearch(); setIsOpen(false); }}
              id="sidebar-quick-search-btn"
              className="w-full flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <Search size={15} className="shrink-0" />
              <span className="flex-1 text-left">Search cases…</span>
              <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono text-[9px]">Ctrl K</kbd>
            </button>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 px-3.5 py-4 overflow-y-auto" id="sidebar-navigation-panel">
          {menuItems.map((item) => {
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
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon size={17} className={`shrink-0 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* PWA Install Button Card in Sidebar */}
        {onInstallApp && (
          <div className="px-3.5 py-2 shrink-0">
            <button
              onClick={onInstallApp}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800/90 hover:bg-slate-750 text-slate-200 text-xs font-semibold py-2.5 transition-colors border border-slate-700/80 cursor-pointer shadow-xs"
              id="sidebar-pwa-install-btn"
            >
              <Smartphone size={14} className="text-amber-400 animate-pulse" />
              <span>Install Desktop / Mobile App</span>
            </button>
          </div>
        )}

        {/* Compliance Footer Link under DPDPA */}
        <div className="px-5 py-2.5 border-t border-slate-800/80 bg-slate-950/40 flex justify-between items-center text-[10px] text-slate-400 font-sans shrink-0">
          <span>DPDPA 2023 Compliant</span>
          <button 
            onClick={() => {
              setActiveTab('privacy');
              setIsOpen(false);
            }}
            className="hover:text-amber-400 cursor-pointer font-semibold underline transition-colors"
          >
            Privacy
          </button>
        </div>

        {/* Footer/Advocate Profile Brief */}
        <div className="border-t border-slate-800 p-3.5 bg-slate-950/80 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-amber-600 to-amber-500 text-slate-950 font-bold text-xs shadow-xs">
                {userInitials || 'AD'}
              </div>
              <div className="overflow-hidden">
                <p className="font-sans text-xs font-semibold text-slate-200 truncate">
                  {userDisplayName}
                </p>
                <p className="font-mono text-[9.5px] text-slate-400 truncate">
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
        </div>
      </aside>
    </>
  );
}
