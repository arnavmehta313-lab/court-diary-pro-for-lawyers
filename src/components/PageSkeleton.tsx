import React from 'react';
import { motion } from 'motion/react';
import { Scale, Clock } from 'lucide-react';

interface PageSkeletonProps {
  targetTab?: string;
  waitSeconds?: number;
}

export default function PageSkeleton({ targetTab = 'dashboard', waitSeconds = 2 }: PageSkeletonProps) {
  // Format target tab title for display
  const getTabTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard': return 'Dashboard Workspace';
      case 'cases': return 'Case Portfolio';
      case 'add-case': return 'Case Wizard';
      case 'daily-diary': return 'Daily Court Diary';
      case 'cause-list': return 'Daily Cause List';
      case 'calendar': return 'Monthly Master Calendar';
      case 'upcoming': return 'Upcoming Hearings';
      case 'notifications': return 'Notification Center';
      case 'reports': return 'Analytics & Reports';
      case 'settings': return 'System Settings';
      default: return 'Page View';
    }
  };

  return (
    <div className="space-y-6 animate-pulse p-1 sm:p-2" id="page-skeleton-loader">
      {/* Top Transition Info Banner */}
      <motion.div 
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 text-amber-900"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-amber-500/20 rounded-lg text-amber-600 animate-spin">
            <Clock size={18} />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 block">
              Loading {getTabTitle(targetTab)}
            </span>
            <span className="text-xs text-amber-700/90 font-medium">
              Preparing case records & court schedule...
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface/80 border border-amber-200 text-[11px] font-mono font-semibold text-amber-800 shadow-xs">
          <Scale size={12} className="text-amber-600" />
          <span>Wait time: &gt; {waitSeconds}s</span>
        </div>
      </motion.div>

      {/* Header Skeleton */}
      <div className="bg-surface rounded-xl border border-slate-150 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="h-7 bg-slate-200 rounded-md w-48 sm:w-64" />
          <div className="h-4 bg-slate-100 rounded-md w-full max-w-md" />
        </div>
        <div className="flex gap-2 shrink-0">
          <div className="h-9 bg-slate-200 rounded-lg w-28" />
          <div className="h-9 bg-slate-200 rounded-lg w-28" />
        </div>
      </div>

      {/* Metrics / Stats Grid Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-surface p-4 sm:p-5 rounded-xl border border-slate-150 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 bg-slate-200 rounded w-20" />
              <div className="h-8 w-8 bg-slate-150 rounded-lg" />
            </div>
            <div className="h-8 bg-slate-200 rounded-md w-16" />
            <div className="h-3 bg-slate-100 rounded w-28" />
          </div>
        ))}
      </div>

      {/* Main Content Skeleton (Table & Side Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table / List Skeleton */}
        <div className="lg:col-span-2 bg-surface rounded-xl border border-slate-150 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="h-5 bg-slate-200 rounded w-36" />
            <div className="h-8 bg-slate-100 rounded-lg w-24" />
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="p-3.5 rounded-lg border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex gap-2">
                    <div className="h-4 bg-slate-200 rounded w-16" />
                    <div className="h-4 bg-amber-100 rounded w-24" />
                  </div>
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
                <div className="h-7 bg-slate-200 rounded-md w-20 shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Side Panel / Charts Skeleton */}
        <div className="bg-surface rounded-xl border border-slate-150 p-5 shadow-xs space-y-4">
          <div className="h-5 bg-slate-200 rounded w-32 border-b border-slate-100 pb-3" />
          <div className="h-48 bg-slate-100 rounded-xl flex items-center justify-center">
            <div className="h-24 w-24 rounded-full border-4 border-slate-200 border-t-amber-400 animate-spin" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-3 bg-slate-100 rounded w-full" />
            <div className="h-3 bg-slate-100 rounded w-4/5" />
            <div className="h-3 bg-slate-100 rounded w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}
